// UC16 – Trả phòng: bảng kê → hóa đơn tạm → thu tiền → hoàn tất; kèm các tình huống ngoại lệ (MH17F).
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const approvalService = require('./approval.service');
const codeGenerator = require('../utils/codeGenerator');
const roomService = require('./room.service');
const bookingService = require('./booking.service');
const paymentService = require('./payment.service');
const billingService = require('./billing.service');
const stayService = require('./stay.service');
const { sum } = require('../utils/money');
const {
  ROOM_STATUS,
  BOOKING_STATUS,
  STAY_STATUS,
  INVOICE_STATUS,
  TRANSACTION_TYPE,
  APPROVAL_STATE,
  TASK_STATUS,
} = require('../constants/status');

const { HoaDon, ChiTietHoaDon, HoSoLuuTru, LichSuDonPhong, GiaoDichThanhToan } = models;

async function findOpenInvoice(maHoSo, t) {
  return HoaDon.findOne({
    where: { MaHoSo: maHoSo, MaTT: INVOICE_STATUS.CHO_THANH_TOAN },
    transaction: t,
    lock: t ? t.LOCK.UPDATE : undefined,
  });
}

/** Ghi lại số tiền và các dòng chi tiết của hóa đơn theo bảng kê mới nhất. */
async function writeInvoice(invoice, bill, t) {
  await invoice.update(
    {
      TienPhong: bill.tienPhong,
      TienDichVu: bill.tienDichVu,
      TienDenBu: bill.tienDenBu,
      TamTinh: bill.tamTinh,
      GiamGia: bill.giamGia,
      TienCocTru: bill.truCoc,
      ThucThu: bill.thucThu,
    },
    { transaction: t },
  );
  await ChiTietHoaDon.destroy({ where: { MaHD: invoice.MaHD }, transaction: t });
  const rows = bill.lines
    .filter((l) => l.loai !== 'DEN_BU' || l.duocTinh)
    .map((l, i) => ({
      MaHD: invoice.MaHD,
      STT: i + 1,
      LoaiKhoan: l.loai,
      TenKhoan: l.loai === 'TIEN_PHONG' ? `Tiền phòng ${bill.phong?.SoPhong || ''}`.trim() : l.ten,
      DonVi: l.donVi,
      SoLuong: l.soLuong,
      DonGia: l.donGia,
      ThanhTien: l.thanhTien,
      MaHangMuc: l.maHangMuc,
    }));
  await ChiTietHoaDon.bulkCreate(rows, { transaction: t });
  return invoice;
}

/** Tính lại hóa đơn đang chờ thanh toán (sau khi đổi dịch vụ, đền bù được duyệt, giảm giá được duyệt…). */
async function refreshInvoice(invoice, t) {
  const bill = await billingService.calculateBill(invoice.MaHoSo, {}, t);
  await writeInvoice(invoice, bill, t);
  return bill;
}

// ---------- MH17C: bảng kê, lập hóa đơn ----------

async function getBillPreview(maHoSo, { giamGia } = {}) {
  const bill = await billingService.calculateBill(maHoSo, { giamGia });
  return { ...bill, canPheDuyetGiamGia: bill.trangThaiGiamGia === APPROVAL_STATE.CHO_DUYET };
}

/**
 * Lập (hoặc lập lại) hóa đơn tạm Chờ thanh toán. Chỉ khi đã có kết quả kiểm tra phòng.
 * Giảm giá vượt ngưỡng: lưu số đề xuất, gửi chủ homestay duyệt, tạm chưa trừ.
 */
async function createInvoice(maHoSo, data, user) {
  const { giamGia = 0, lyDoGiamGia, ghiChu, tenCongTy, maSoThue, diaChi } = data;
  const result = await db.transaction(async (t) => {
    const stay = await stayService.findStay(maHoSo, t, true);
    if (stay.TrangThai !== STAY_STATUS.SAN_SANG_THANH_TOAN) {
      throw new AppError('STAY_NOT_INSPECTED', 'Chờ kết quả kiểm tra phòng trước khi lập bảng kê', 409);
    }
    const paid = await HoaDon.count({ where: { MaHoSo: maHoSo, MaTT: INVOICE_STATUS.DA_THANH_TOAN }, transaction: t });
    if (paid) throw new AppError('INVOICE_ALREADY_PAID', 'Hồ sơ đã có hóa đơn đã thanh toán', 409);

    const preview = await billingService.calculateBill(maHoSo, { giamGia }, t);
    if (giamGia > 0 && !lyDoGiamGia) throw new AppError('DISCOUNT_REASON_REQUIRED', 'Cần chọn lý do giảm giá', 400);

    let invoice = await findOpenInvoice(maHoSo, t);
    const oldDiscount = invoice ? { soTien: invoice.GiamGiaDeXuat, trangThai: invoice.TrangThaiGiamGia } : null;
    const info = {
      GhiChu: ghiChu || null,
      TenCongTy: tenCongTy || null,
      MaSoThue: maSoThue || null,
      DiaChiXuatHD: diaChi || null,
      LyDoGiamGia: giamGia > 0 ? lyDoGiamGia : null,
      GiamGiaDeXuat: giamGia,
      TrangThaiGiamGia: preview.trangThaiGiamGia,
      NguoiLap: user.maND,
    };

    // Giữ kết quả duyệt cũ nếu số giảm không đổi
    if (oldDiscount && oldDiscount.soTien === giamGia && [APPROVAL_STATE.CHO_DUYET, APPROVAL_STATE.DA_DUYET].includes(oldDiscount.trangThai)) {
      info.TrangThaiGiamGia = oldDiscount.trangThai;
    }

    if (invoice) {
      await invoice.update(info, { transaction: t });
    } else {
      invoice = await HoaDon.create(
        { MaHD: await codeGenerator.generate(HoaDon, 'MaHD', 'HD', t), MaHoSo: maHoSo, MaDP: stay.MaDP, MaTT: INVOICE_STATUS.CHO_THANH_TOAN, ...info },
        { transaction: t },
      );
    }

    const needNewApproval =
      info.TrangThaiGiamGia === APPROVAL_STATE.CHO_DUYET &&
      !(oldDiscount && oldDiscount.soTien === giamGia && oldDiscount.trangThai === APPROVAL_STATE.CHO_DUYET);
    if (needNewApproval) {
      await approvalService.create(
        { loai: 'GIAM_GIA', maThamChieu: invoice.MaHD, soTien: giamGia, lyDo: `Giảm giá hóa đơn ${invoice.MaHD}: ${lyDoGiamGia}`, nguoiDeXuat: user.maND },
        t,
      );
    }

    const bill = await refreshInvoice(invoice, t);
    return { invoice, bill };
  });

  await auditLogService.log(user.maND, 'THEM', 'HoaDon', result.invoice.MaHD, null, { ThucThu: result.bill.thucThu });
  return { maHD: result.invoice.MaHD, ...result.bill };
}

// ---------- MH17D: thu tiền ----------

/**
 * Thanh toán hóa đơn khi trả phòng. Có thể tách nhiều phương thức.
 * - Còn khoản đền bù/giảm giá chờ duyệt: không cho thu.
 * - Thu thiếu: chỉ lưu khi choPhepThieu (hóa đơn giữ trạng thái Chờ thanh toán).
 * - Cọc lớn hơn tổng: ghi giao dịch HOAN_TIEN theo maPTHoan.
 */
async function payInvoice({ maHD, payments = [], tienKhachDua, choPhepThieu = false, maPTHoan }, user) {
  const result = await db.transaction(async (t) => {
    const invoice = await HoaDon.findByPk(maHD, { transaction: t, lock: t.LOCK.UPDATE });
    if (!invoice) throw new AppError('INVOICE_NOT_FOUND', 'Không tìm thấy hóa đơn', 404);
    if (invoice.MaTT !== INVOICE_STATUS.CHO_THANH_TOAN) {
      throw new AppError('INVOICE_INVALID_STATUS', 'Hóa đơn không ở trạng thái chờ thanh toán', 409);
    }

    const bill = await refreshInvoice(invoice, t);
    if (bill.coKhoanChoDuyet) {
      throw new AppError('INVOICE_PENDING_APPROVAL', 'Còn khoản đền bù hoặc giảm giá chờ chủ homestay duyệt', 409);
    }

    const daThu = await paymentService.getPaidForInvoice(maHD, t);
    const conPhaiThu = invoice.ThucThu - daThu;
    const giaoDichs = [];

    if (conPhaiThu < 0) {
      // Cọc lớn hơn tổng: hoàn phần chênh cho khách
      if (!maPTHoan) throw new AppError('REFUND_METHOD_REQUIRED', 'Chọn cách hoàn tiền cho khách', 400);
      giaoDichs.push(
        await paymentService.recordTransaction(
          { maHD, maDP: invoice.MaDP, loai: TRANSACTION_TYPE.HOAN_TIEN, maPT: maPTHoan, soTien: -conPhaiThu, noiDung: `Hoàn chênh lệch cọc ${maHD}`, nguoiThu: user.maND },
          t,
        ),
      );
    } else {
      const tong = sum(payments, (p) => p.soTien);
      if (tong > conPhaiThu) {
        throw new AppError('PAYMENT_OVER_TOTAL', `Số tiền vượt số cần thu (${conPhaiThu.toLocaleString('vi-VN')} đ)`, 422);
      }
      if (tong < conPhaiThu && !choPhepThieu) {
        throw new AppError('PAYMENT_NOT_ENOUGH', `Còn thiếu ${(conPhaiThu - tong).toLocaleString('vi-VN')} đ`, 422, { conThieu: conPhaiThu - tong });
      }
      for (const p of payments) {
        giaoDichs.push(
          await paymentService.recordTransaction(
            { maHD, maDP: invoice.MaDP, loai: TRANSACTION_TYPE.THANH_TOAN, maPT: p.maPT, soTien: p.soTien, noiDung: `Thanh toán ${maHD}`, nguoiThu: user.maND },
            t,
          ),
        );
      }
    }

    const thuDuoc = sum(giaoDichs.filter((g) => g.MaLoaiGD === TRANSACTION_TYPE.THANH_TOAN), (g) => g.SoTien);
    const conThieu = Math.max(0, conPhaiThu - thuDuoc);
    if (conThieu === 0) {
      await invoice.update({ MaTT: INVOICE_STATUS.DA_THANH_TOAN, NgayThanhToan: new Date() }, { transaction: t });
    }
    return { invoice, giaoDichs, conThieu, thuDuoc };
  });

  await auditLogService.log(user.maND, 'THEM', 'GiaoDichThanhToan', result.giaoDichs.map((g) => g.MaGD).join(','), null, {
    maHD,
    trangThai: result.invoice.MaTT,
  });
  return {
    hoaDon: result.invoice,
    giaoDichs: result.giaoDichs,
    conThieu: result.conThieu,
    tienThoi: tienKhachDua ? Math.max(0, tienKhachDua - result.thuDuoc) : 0,
  };
}

// ---------- MH17E: hoàn tất ----------

async function checkout(maHoSo, user) {
  const stay = await db.transaction(async (t) => {
    const s = await stayService.findStay(maHoSo, t, true);
    if (s.TrangThai === STAY_STATUS.DA_TRA_PHONG) throw new AppError('STAY_NOT_ACTIVE', 'Hồ sơ đã trả phòng', 409);
    const invoice = await HoaDon.findOne({ where: { MaHoSo: maHoSo, MaTT: INVOICE_STATUS.DA_THANH_TOAN }, transaction: t });
    if (!invoice) throw new AppError('INVOICE_NOT_PAID', 'Hóa đơn chưa thanh toán đủ, chưa trả phòng được', 409);

    await s.update({ TrangThai: STAY_STATUS.DA_TRA_PHONG, GioTraThucTe: new Date(), NguoiTraPhong: user.maND }, { transaction: t });
    await roomService.changeStatus(s.MaPhong, ROOM_STATUS.CHO_DON, t);
    await bookingService.changeStatus(s.MaDP, BOOKING_STATUS.HOAN_TAT, t);
    return s;
  });
  await auditLogService.log(user.maND, 'SUA', 'HoSoLuuTru', maHoSo, null, { TrangThai: stay.TrangThai });
  return getCheckoutSummary(maHoSo);
}

async function getCheckoutSummary(maHoSo) {
  const stay = await stayService.getStay(maHoSo);
  const invoice = stay.hoaDon;
  const giaoDichs = invoice ? await GiaoDichThanhToan.findAll({ where: { MaHD: invoice.MaHD }, order: [['ThoiGian', 'ASC']] }) : [];
  return { hoSo: stay, hoaDon: invoice, giaoDichs };
}

// ---------- MH17F: ngoại lệ ----------

/** Khách trả sớm: tính lại số đêm (1 ≤ số đêm ≤ số đêm đã đặt). */
async function updateNights(maHoSo, { soDem, ghiChu }, user) {
  return db.transaction(async (t) => {
    const stay = await HoSoLuuTru.findByPk(maHoSo, { include: [{ model: models.DatPhong, as: 'datPhong' }], transaction: t, lock: t.LOCK.UPDATE });
    if (!stay) throw new AppError('STAY_NOT_FOUND', 'Không tìm thấy hồ sơ lưu trú', 404);
    if (stay.TrangThai === STAY_STATUS.DA_TRA_PHONG) throw new AppError('STAY_NOT_ACTIVE', 'Hồ sơ đã trả phòng', 409);
    if (soDem < 1 || soDem > stay.datPhong.SoDem) {
      throw new AppError('INVALID_NIGHTS', `Số đêm phải từ 1 đến ${stay.datPhong.SoDem}`, 400);
    }
    const note = `Trả sớm: tính ${soDem}/${stay.datPhong.SoDem} đêm${ghiChu ? ` – ${ghiChu}` : ''}`;
    await stay.update({ SoDemTinhTien: soDem, GhiChu: [stay.GhiChu, note].filter(Boolean).join('\n') }, { transaction: t });
    const invoice = await findOpenInvoice(maHoSo, t);
    if (invoice) await refreshInvoice(invoice, t);
    await auditLogService.log(user.maND, 'SUA', 'HoSoLuuTru', maHoSo, null, { SoDemTinhTien: soDem });
    return stay;
  });
}

/** Quá giờ trả phòng: ghi nhận gia hạn, tạo yêu cầu chủ homestay duyệt (loại GIA_HAN). */
async function requestLateCheckout(maHoSo, { soPhut, phiDeXuat = 0, ghiChu }, user) {
  return db.transaction(async (t) => {
    const stay = await stayService.findStay(maHoSo, t, true);
    const note = `Gia hạn trả phòng ${soPhut} phút${ghiChu ? ` – ${ghiChu}` : ''}`;
    await stay.update({ GhiChu: [stay.GhiChu, note].filter(Boolean).join('\n') }, { transaction: t });
    const request = await approvalService.create(
      { loai: 'GIA_HAN', maThamChieu: maHoSo, soTien: phiDeXuat, lyDo: note, nguoiDeXuat: user.maND },
      t,
    );
    return { maHoSo, yeuCau: request };
  });
}

/** Hoàn tác trả phòng khi chưa thu tiền: hủy hóa đơn tạm, hồ sơ về Đang lưu trú. */
async function cancelCheckout(maHoSo, user) {
  const stay = await db.transaction(async (t) => {
    const s = await stayService.findStay(maHoSo, t, true);
    if (s.TrangThai === STAY_STATUS.DA_TRA_PHONG) throw new AppError('STAY_NOT_ACTIVE', 'Hồ sơ đã trả phòng, không hoàn tác được', 409);
    const invoice = await findOpenInvoice(maHoSo, t);
    if (invoice) {
      const daThu = await GiaoDichThanhToan.count({ where: { MaHD: invoice.MaHD }, transaction: t });
      if (daThu) throw new AppError('INVOICE_HAS_PAYMENT', 'Hóa đơn đã có giao dịch thu tiền, không hoàn tác được', 409);
      await invoice.update({ MaTT: INVOICE_STATUS.DA_HUY }, { transaction: t });
    }
    await LichSuDonPhong.destroy({ where: { MaHoSo: maHoSo, TrangThai: TASK_STATUS.CHO_NHAN }, transaction: t });
    await s.update({ TrangThai: STAY_STATUS.DANG_LUU_TRU }, { transaction: t });
    return s;
  });
  await auditLogService.log(user.maND, 'SUA', 'HoSoLuuTru', maHoSo, null, { TrangThai: stay.TrangThai, hoanTac: true });
  return stay;
}

// ---------- Kết quả phê duyệt giảm giá (Nam gọi lại) ----------

async function onDiscountDecision(yeuCau, state, t) {
  const invoice = await HoaDon.findByPk(yeuCau.maThamChieu, { transaction: t });
  if (!invoice || invoice.MaTT !== INVOICE_STATUS.CHO_THANH_TOAN) return;
  await invoice.update({ TrangThaiGiamGia: state }, { transaction: t });
  await refreshInvoice(invoice, t);
}

approvalService.onApproved('GIAM_GIA', (yeuCau, t) => onDiscountDecision(yeuCau, APPROVAL_STATE.DA_DUYET, t));
if (typeof approvalService.onRejected === 'function') {
  approvalService.onRejected('GIAM_GIA', (yeuCau, t) => onDiscountDecision(yeuCau, APPROVAL_STATE.TU_CHOI, t));
}

module.exports = {
  getBillPreview,
  createInvoice,
  refreshInvoice,
  payInvoice,
  checkout,
  getCheckoutSummary,
  updateNights,
  requestLateCheckout,
  cancelCheckout,
};
