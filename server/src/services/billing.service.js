// Tính bảng kê chi phí khi trả phòng. Dùng cho xem trước (MH17C), lập hóa đơn và Nam đối chiếu báo cáo.
// Hàm cung cấp cho người khác: calculateBill(maHoSo).
const { Op } = require('sequelize');
const models = require('../models');
const AppError = require('../utils/AppError');
const paramService = require('./param.service');
const paymentService = require('./payment.service');
const { sum, multiply, toMoney } = require('../utils/money');
const { APPROVAL_STATE, INVOICE_STATUS } = require('../constants/status');

const { HoSoLuuTru, DatPhong, KhachHang, Phong, SuDungDichVu, DichVu, LichSuDonPhong, HoaDon } = models;

const DEFAULT_DISCOUNT_LIMIT = 10; // % – TS_TC01: giảm quá mức này cần chủ homestay duyệt

/** Gom các lần dùng cùng dịch vụ, cùng đơn giá thành một dòng: Thuê xe máy × 2 ngày. */
function groupServices(usages) {
  const map = new Map();
  usages.forEach((u) => {
    const key = `${u.maDV}|${u.donGia}`;
    const row = map.get(key) || { maDV: u.maDV, ten: u.ten, donVi: u.donVi, donGia: u.donGia, soLuong: 0, maHangMuc: u.maHangMuc };
    row.soLuong += u.soLuong;
    map.set(key, row);
  });
  return [...map.values()].map((r) => ({ ...r, thanhTien: multiply(r.donGia, r.soLuong) }));
}

/**
 * Hàm thuần tính bảng kê (có kiểm thử).
 * - Đền bù chỉ cộng khi đã duyệt; khoản chờ duyệt hiện nhưng không tính; bị từ chối thì gạch.
 * - Giảm giá chưa được duyệt (giamGiaDuocTinh = false) không trừ vào tổng.
 * - thucThu âm nghĩa là cọc lớn hơn tổng, phải hoàn lại khách.
 */
function computeBill({ soDem, donGia, dichVus = [], denBus = [], giamGia = 0, giamGiaDuocTinh = true, tienCoc = 0 }) {
  const tienPhong = multiply(donGia, soDem);
  const serviceLines = groupServices(dichVus);
  const tienDichVu = sum(serviceLines, (l) => l.thanhTien);

  const compensationLines = denBus.map((d) => ({
    maLS: d.maLS,
    ten: d.moTa ? `Đền bù: ${d.moTa}` : 'Đền bù hư hỏng',
    soTien: toMoney(d.soTien),
    trangThai: d.trangThai,
    duocTinh: d.trangThai === APPROVAL_STATE.DA_DUYET,
  }));
  const tienDenBu = sum(compensationLines.filter((d) => d.duocTinh), (d) => d.soTien);
  const tienDenBuChoDuyet = sum(compensationLines.filter((d) => d.trangThai === APPROVAL_STATE.CHO_DUYET), (d) => d.soTien);

  const tamTinh = tienPhong + tienDichVu + tienDenBu;
  const giamGiaDeXuat = Math.max(0, toMoney(giamGia));
  const giamGiaApDung = giamGiaDuocTinh ? Math.min(giamGiaDeXuat, tamTinh) : 0;
  const truCoc = Math.max(0, toMoney(tienCoc));
  const thucThu = tamTinh - giamGiaApDung - truCoc;

  const lines = [
    { loai: 'TIEN_PHONG', ten: 'Tiền phòng', donVi: 'đêm', soLuong: soDem, donGia, thanhTien: tienPhong, maHangMuc: 'TIEN_PHONG' },
    ...serviceLines.map((l) => ({ loai: 'DICH_VU', ...l })),
    ...compensationLines.map((d) => ({
      loai: 'DEN_BU',
      maLS: d.maLS,
      ten: d.ten,
      donVi: 'lần',
      soLuong: 1,
      donGia: d.soTien,
      thanhTien: d.soTien,
      maHangMuc: 'DEN_BU',
      trangThai: d.trangThai,
      duocTinh: d.duocTinh,
    })),
  ];

  return {
    lines,
    tienPhong,
    tienDichVu,
    tienDenBu,
    tienDenBuChoDuyet,
    tamTinh,
    giamGia: giamGiaApDung,
    giamGiaChoDuyet: giamGiaDuocTinh ? 0 : giamGiaDeXuat,
    truCoc,
    thucThu,
    canThu: Math.max(0, thucThu),
    hoanLaiKhach: Math.max(0, -thucThu),
    coKhoanChoDuyet: tienDenBuChoDuyet > 0 || !giamGiaDuocTinh,
  };
}

/** Giảm giá vượt ngưỡng % trên tạm tính thì cần chủ homestay duyệt. Đúng bằng ngưỡng thì không cần. */
function discountNeedsApproval(giamGia, tamTinh, nguong = DEFAULT_DISCOUNT_LIMIT) {
  return toMoney(giamGia) > Math.round((tamTinh * nguong) / 100);
}

async function discountLimit() {
  const value = Number(await paramService.get('TS_TC01'));
  return value >= 0 && !Number.isNaN(value) ? value : DEFAULT_DISCOUNT_LIMIT;
}

/**
 * Bảng kê của một hồ sơ lưu trú.
 * options.giamGia: số giảm muốn xem thử (MH17C). Không truyền thì lấy theo hóa đơn tạm đang có.
 */
async function calculateBill(maHoSo, options = {}, t = null) {
  const stay = await HoSoLuuTru.findByPk(maHoSo, {
    include: [
      { model: DatPhong, as: 'datPhong' },
      { model: KhachHang, as: 'khachHang', attributes: ['MaKH', 'HoTen', 'SoDienThoai', 'Email'] },
      { model: Phong, as: 'phong', attributes: ['MaPhong', 'SoPhong'] },
    ],
    transaction: t,
  });
  if (!stay) throw new AppError('STAY_NOT_FOUND', 'Không tìm thấy hồ sơ lưu trú', 404);

  const [usages, tasks, tienCoc, invoice, nguong] = await Promise.all([
    SuDungDichVu.findAll({
      where: { MaHoSo: maHoSo, DaHuy: false },
      include: [{ model: DichVu, as: 'dichVu', attributes: ['TenDV', 'DonViTinh', 'MaHangMuc'] }],
      order: [['ThoiGian', 'ASC']],
      transaction: t,
    }),
    LichSuDonPhong.findAll({ where: { MaHoSo: maHoSo, PhiDenBu: { [Op.gt]: 0 } }, order: [['MaLS', 'ASC']], transaction: t }),
    paymentService.getPaidDeposit(stay.MaDP, t),
    HoaDon.findOne({
      where: { MaHoSo: maHoSo, MaTT: { [Op.ne]: INVOICE_STATUS.DA_HUY } },
      order: [['NgayLap', 'DESC']],
      transaction: t,
    }),
    discountLimit(),
  ]);

  const soDem = stay.SoDemTinhTien || stay.datPhong.SoDem;
  const base = {
    soDem,
    donGia: stay.datPhong.DonGia,
    dichVus: usages.map((u) => ({
      maDV: u.MaDV,
      ten: u.dichVu?.TenDV,
      donVi: u.dichVu?.DonViTinh,
      donGia: u.DonGia,
      soLuong: u.SoLuong,
      maHangMuc: u.dichVu?.MaHangMuc,
    })),
    denBus: tasks.map((task) => ({ maLS: task.MaLS, moTa: task.MoTaHuHong, soTien: task.PhiDenBu, trangThai: task.TrangThaiDenBu })),
    tienCoc,
  };

  // Giảm giá: xem thử theo số mới, hoặc theo trạng thái đang lưu trên hóa đơn tạm
  let giamGia = 0;
  let giamGiaDuocTinh = true;
  let trangThaiGiamGia = APPROVAL_STATE.KHONG;
  if (options.giamGia !== undefined && options.giamGia !== null && options.giamGia !== '') {
    giamGia = toMoney(options.giamGia);
    const tamTinh = computeBill(base).tamTinh;
    giamGiaDuocTinh = !discountNeedsApproval(giamGia, tamTinh, nguong);
    trangThaiGiamGia = giamGiaDuocTinh ? APPROVAL_STATE.KHONG : APPROVAL_STATE.CHO_DUYET;
  } else if (invoice) {
    giamGia = invoice.GiamGiaDeXuat;
    trangThaiGiamGia = invoice.TrangThaiGiamGia;
    giamGiaDuocTinh = [APPROVAL_STATE.KHONG, APPROVAL_STATE.DA_DUYET].includes(trangThaiGiamGia);
    if (trangThaiGiamGia === APPROVAL_STATE.TU_CHOI) giamGia = 0;
  }

  const bill = computeBill({ ...base, giamGia, giamGiaDuocTinh });
  return {
    maHoSo,
    maDP: stay.MaDP,
    trangThaiHoSo: stay.TrangThai,
    khach: stay.khachHang,
    phong: stay.phong,
    ngayNhan: stay.datPhong.NgayNhan,
    ngayTra: stay.datPhong.NgayTra,
    soDemDat: stay.datPhong.SoDem,
    ...bill,
    giamGiaDeXuat: giamGia,
    trangThaiGiamGia,
    nguongGiamGia: nguong,
    hoaDon: invoice ? { MaHD: invoice.MaHD, MaTT: invoice.MaTT } : null,
  };
}

module.exports = { DEFAULT_DISCOUNT_LIMIT, groupServices, computeBill, discountNeedsApproval, calculateBill };
