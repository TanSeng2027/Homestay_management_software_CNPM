// UC22 – Giao dịch, đối soát, hoàn tiền (Kế toán).
// Bảng GiaoDichThanhToan do Nhân ghi; module này chỉ đọc và cập nhật cột đối soát.
const { Op, fn, col } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const approvalService = require('./approval.service');
const paymentService = require('./payment.service');
const { atTime, addDays } = require('../utils/date');
const { CN } = require('../constants/permissions');
const { RECONCILE_STATUS, TRANSACTION_TYPE, APPROVAL_STATUS, APPROVAL_TYPE } = require('../constants/status');

const { GiaoDichThanhToan, YeuCauPheDuyet, DatPhong, KhachHang } = models;

const REFUND_PENDING = 'CHO_XU_LY';
const REFUND_DONE = 'DA_XU_LY';

function buildWhere({ tuNgay, denNgay, loai, maPT, trangThaiDoiSoat, q }) {
  const where = {};
  if (tuNgay || denNgay) {
    where.ThoiGian = {};
    if (tuNgay) where.ThoiGian[Op.gte] = atTime(tuNgay, '00:00');
    if (denNgay) where.ThoiGian[Op.lt] = atTime(addDays(denNgay, 1), '00:00');
  }
  if (loai) where.MaLoaiGD = loai;
  if (maPT) where.MaPT = maPT;
  if (trangThaiDoiSoat) where.TrangThaiDoiSoat = trangThaiDoiSoat;
  if (q) {
    const like = { [Op.like]: `%${q}%` };
    where[Op.or] = [{ MaGD: like }, { MaHD: like }, { MaDP: like }];
  }
  return where;
}

async function listTransactions(query = {}) {
  const where = buildWhere(query);
  const limit = Math.min(Number(query.pageSize) || 20, 100);
  const page = Math.max(Number(query.page) || 1, 1);
  const { rows, count } = await GiaoDichThanhToan.findAndCountAll({
    where,
    order: [['ThoiGian', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });

  // Tổng tính trên toàn bộ kết quả lọc, không chỉ trang hiện tại
  const sums = await GiaoDichThanhToan.findAll({
    where,
    attributes: ['MaLoaiGD', [fn('SUM', col('SoTien')), 'tong'], [fn('COUNT', col('MaGD')), 'soLuong']],
    group: ['MaLoaiGD'],
    raw: true,
  });
  const sumOf = (type) => Number(sums.find((s) => s.MaLoaiGD === type)?.tong || 0);
  const soSaiLech = await GiaoDichThanhToan.count({ where: { ...where, TrangThaiDoiSoat: RECONCILE_STATUS.SAI_LECH } });

  return {
    rows,
    tongHop: {
      tongThu: sumOf(TRANSACTION_TYPE.THU_COC) + sumOf(TRANSACTION_TYPE.THANH_TOAN),
      tongHoan: sumOf(TRANSACTION_TYPE.HOAN_TIEN),
      soSaiLech,
    },
    meta: { page, pageSize: limit, total: count },
  };
}

/** Đánh dấu nhiều giao dịch Đã khớp hoặc Có sai lệch (sai lệch bắt buộc ghi chú). */
async function reconcile({ maGDs, trangThai, ghiChu }, user) {
  if (trangThai === RECONCILE_STATUS.SAI_LECH && !ghiChu?.trim()) {
    throw new AppError('RECONCILE_NOTE_REQUIRED', 'Cần ghi chú khi đánh dấu sai lệch', 400);
  }
  const [count] = await GiaoDichThanhToan.update(
    { TrangThaiDoiSoat: trangThai, GhiChuDoiSoat: ghiChu?.trim() || null },
    { where: { MaGD: { [Op.in]: maGDs } } },
  );
  if (!count) throw new AppError('TRANSACTION_NOT_FOUND', 'Không tìm thấy giao dịch', 404);
  await auditLogService.log(user.maND, 'SUA', 'GiaoDichThanhToan', maGDs.join(','), null, { TrangThaiDoiSoat: trangThai, ghiChu },
    { maCN: CN.GIAO_DICH });
  return { soGiaoDich: count, trangThai };
}

// ---------- Hoàn tiền sau khi chủ homestay duyệt ----------

// Khi yêu cầu HOAN_TIEN được duyệt: tạo việc hoàn tiền cho kế toán
approvalService.onApproved(APPROVAL_TYPE.HOAN_TIEN, async (yeuCau, t) => {
  await YeuCauPheDuyet.update({ TrangThaiXuLy: REFUND_PENDING }, { where: { MaYC: yeuCau.maYC }, transaction: t });
});

async function listRefunds({ trangThaiXuLy = REFUND_PENDING } = {}) {
  const rows = await YeuCauPheDuyet.findAll({
    where: { Loai: APPROVAL_TYPE.HOAN_TIEN, TrangThai: APPROVAL_STATUS.DA_DUYET, TrangThaiXuLy: trangThaiXuLy },
    order: [['ThoiGianDuyet', 'ASC']],
  });
  const bookings = rows.length
    ? await DatPhong.findAll({
        where: { MaDP: rows.map((r) => r.MaThamChieu) },
        attributes: ['MaDP'],
        include: [{ model: KhachHang, as: 'khachHang', attributes: ['HoTen', 'SoDienThoai'] }],
      })
    : [];
  return rows.map((r) => {
    const b = bookings.find((x) => x.MaDP === r.MaThamChieu);
    return { ...r.toJSON(), khach: b?.khachHang?.HoTen || null, soDienThoai: b?.khachHang?.SoDienThoai || null };
  });
}

/** Lễ tân (kế toán) chi hoàn tiền cho yêu cầu đã duyệt: ghi giao dịch HOAN_TIEN theo đơn. */
async function processRefund({ maYC, maPT, ghiChu }, user) {
  return db.transaction(async (t) => {
    const yc = await YeuCauPheDuyet.findByPk(maYC, { transaction: t, lock: t.LOCK.UPDATE });
    if (!yc || yc.Loai !== APPROVAL_TYPE.HOAN_TIEN) throw new AppError('REFUND_NOT_FOUND', 'Không tìm thấy yêu cầu hoàn tiền', 404);
    if (yc.TrangThai !== APPROVAL_STATUS.DA_DUYET) throw new AppError('REFUND_NOT_APPROVED', 'Yêu cầu hoàn tiền chưa được duyệt', 409);
    if (yc.TrangThaiXuLy === REFUND_DONE) throw new AppError('REFUND_ALREADY_DONE', 'Khoản này đã hoàn', 409);

    const gd = await paymentService.recordTransaction(
      { maDP: yc.MaThamChieu, loai: TRANSACTION_TYPE.HOAN_TIEN, maPT, soTien: yc.SoTien, noiDung: `Hoàn tiền YC${yc.MaYC}${ghiChu ? ` – ${ghiChu}` : ''}`, nguoiThu: user.maND },
      t,
    );
    await yc.update(
      {
        TrangThaiXuLy: REFUND_DONE,
        DuLieu: { ...(yc.DuLieu || {}), maGD: gd.MaGD },
        LichSu: [...yc.LichSu, { thoiGian: new Date().toISOString(), hanhDong: 'HOAN_TIEN', nguoi: user.maND, ghiChu: gd.MaGD }],
      },
      { transaction: t },
    );
    await auditLogService.log(user.maND, 'THEM', 'GiaoDichThanhToan', gd.MaGD, null, { maYC, soTien: yc.SoTien },
      { maCN: CN.GIAO_DICH });
    return { yeuCau: yc, giaoDich: gd };
  });
}

module.exports = { listTransactions, reconcile, listRefunds, processRefund };
