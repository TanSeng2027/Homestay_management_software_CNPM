// UC20 – Giao nhận ca: hệ thống tổng hợp số liệu ca, người bàn giao đếm tiền, người nhận xác nhận.
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const { shiftWindow } = require('./staff.service');
const { today, addDays } = require('../utils/date');
const { TRANSACTION_TYPE, PAYMENT_METHOD, BOOKING_STATUS, STAY_STATUS, HANDOVER_STATUS, APPROVAL_STATUS } = require('../constants/status');

const { GiaoCa, CaTruc, NhanVien, PhanCa, HoSoLuuTru, GiaoDichThanhToan, DatPhong, Phong, YeuCauPheDuyet } = models;

/** Tiền theo phương thức: thu (cọc + thanh toán) trừ hoàn. Hàm thuần, có kiểm thử. */
function cashByMethod(transactions) {
  const result = Object.fromEntries(Object.values(PAYMENT_METHOD).map((m) => [m, 0]));
  transactions.forEach((g) => {
    const sign = g.MaLoaiGD === TRANSACTION_TYPE.HOAN_TIEN ? -1 : 1;
    result[g.MaPT] = (result[g.MaPT] || 0) + sign * g.SoTien;
  });
  return result;
}

async function staffOf(user, t = null) {
  const staff = await NhanVien.findOne({ where: { MaND: user.maND }, transaction: t });
  if (!staff) throw new AppError('STAFF_NOT_LINKED', 'Tài khoản chưa gắn với hồ sơ nhân viên', 404);
  return staff;
}

/** Ca đang diễn ra lúc này (ưu tiên ca được phân cho người dùng). */
async function currentShift(staff, now = new Date()) {
  const shifts = await CaTruc.findAll();
  const d = today(now);
  for (const day of [d, addDays(d, -1)]) {
    const mine = await PhanCa.findAll({ where: { MaNV: staff.MaNV, Ngay: day } });
    for (const s of shifts.filter((x) => mine.some((p) => p.MaCa === x.MaCa))) {
      const w = shiftWindow(day, s.GioBatDau, s.GioKetThuc);
      if (now >= w.start && now < w.end) return { maCa: s.MaCa, ngay: day };
    }
  }
  const any = shifts.find((s) => {
    const w = shiftWindow(d, s.GioBatDau, s.GioKetThuc);
    return now >= w.start && now < w.end;
  });
  return { maCa: any?.MaCa || shifts[0]?.MaCa, ngay: d };
}

async function buildSummary(maCa, ngay, t = null) {
  const ca = await CaTruc.findByPk(maCa, { transaction: t });
  if (!ca) throw new AppError('SHIFT_NOT_FOUND', 'Không tìm thấy ca trực', 404);
  const { start, end } = shiftWindow(ngay, ca.GioBatDau, ca.GioKetThuc);
  const inWindow = { [Op.gte]: start, [Op.lt]: end };

  const [checkIns, checkOuts, txs, pendingBookings, notes, pendingApprovals] = await Promise.all([
    HoSoLuuTru.count({ where: { GioNhanThucTe: inWindow }, transaction: t }),
    HoSoLuuTru.count({ where: { GioTraThucTe: inWindow }, transaction: t }),
    GiaoDichThanhToan.findAll({ where: { ThoiGian: inWindow }, attributes: ['MaPT', 'MaLoaiGD', 'SoTien'], transaction: t }),
    DatPhong.count({ where: { MaTT: BOOKING_STATUS.CHO_XAC_NHAN }, transaction: t }),
    HoSoLuuTru.findAll({ where: { TrangThai: { [Op.ne]: STAY_STATUS.DA_TRA_PHONG }, GhiChu: { [Op.ne]: null } }, include: [{ model: Phong, as: 'phong', attributes: ['SoPhong'] }], transaction: t }),
    YeuCauPheDuyet.count({ where: { TrangThai: APPROVAL_STATUS.CHO_DUYET }, transaction: t }),
  ]);
  const byMethod = cashByMethod(txs);
  const viecTon = [];
  if (pendingBookings) viecTon.push(`${pendingBookings} đơn chờ xác nhận`);
  if (pendingApprovals) viecTon.push(`${pendingApprovals} yêu cầu chờ chủ homestay duyệt`);
  notes.forEach((s) => viecTon.push(`${s.phong?.SoPhong}: ${String(s.GhiChu).split('\n').pop()}`));

  return {
    ca: ca.toJSON(),
    ngay,
    batDau: start,
    ketThuc: end,
    luotNhanPhong: checkIns,
    luotTraPhong: checkOuts,
    soGiaoDich: txs.length,
    tienTheoPhuongThuc: byMethod,
    tienMatHeThong: byMethod[PAYMENT_METHOD.TIEN_MAT],
    viecTon,
  };
}

/** Tóm tắt ca cho form bàn giao (MH21) và danh sách người có thể nhận ca. */
async function getSummary({ maCa, ngay }, user) {
  const staff = await staffOf(user);
  const target = maCa && ngay ? { maCa, ngay } : await currentShift(staff);
  const summary = await buildSummary(target.maCa, target.ngay);
  const receivers = await NhanVien.findAll({ where: { DangLamViec: true, MaNV: { [Op.ne]: staff.MaNV } }, order: [['HoTen', 'ASC']] });
  // Gợi ý người trực ca kế tiếp
  const shifts = await CaTruc.findAll({ order: [['GioBatDau', 'ASC']] });
  const idx = shifts.findIndex((s) => s.MaCa === target.maCa);
  const next = shifts[(idx + 1) % shifts.length];
  const nextDay = idx === shifts.length - 1 ? addDays(target.ngay, 1) : target.ngay;
  const nextAssign = next ? await PhanCa.findAll({ where: { MaCa: next.MaCa, Ngay: nextDay } }) : [];
  return { ...summary, nguoiBanGiao: staff, nguoiNhanGoiY: nextAssign.map((p) => p.MaNV), dsNguoiNhan: receivers };
}

async function create({ maCa, ngay, nguoiNhan, tienMatThucDem, noiDung, giaiTrinh }, user) {
  const row = await db.transaction(async (t) => {
    const staff = await staffOf(user, t);
    if (nguoiNhan === staff.MaNV) throw new AppError('HANDOVER_SELF', 'Không bàn giao cho chính mình', 400);
    if (!(await NhanVien.findByPk(nguoiNhan, { transaction: t }))) throw new AppError('STAFF_NOT_FOUND', 'Không tìm thấy người nhận ca', 404);
    const existed = await GiaoCa.count({
      where: { MaCa: maCa, Ngay: ngay, NguoiBanGiao: staff.MaNV, TrangThai: { [Op.in]: [HANDOVER_STATUS.CHO_XAC_NHAN, HANDOVER_STATUS.DA_NHAN] } },
      transaction: t,
    });
    if (existed) throw new AppError('HANDOVER_EXISTS', 'Ca này đã có biên bản bàn giao', 409);

    const summary = await buildSummary(maCa, ngay, t);
    const chenhLech = tienMatThucDem - summary.tienMatHeThong;
    if (chenhLech !== 0 && !giaiTrinh?.trim()) {
      throw new AppError('HANDOVER_EXPLANATION_REQUIRED', `Tiền mặt chênh lệch ${chenhLech.toLocaleString('vi-VN')} đ, cần nhập giải trình`, 422);
    }
    return GiaoCa.create(
      {
        MaCa: maCa,
        Ngay: ngay,
        NguoiBanGiao: staff.MaNV,
        NguoiNhan: nguoiNhan,
        TienMatHeThong: summary.tienMatHeThong,
        TienMatThucDem: tienMatThucDem,
        ChenhLech: chenhLech,
        NoiDung: noiDung,
        GiaiTrinh: giaiTrinh?.trim() || null,
        TomTat: summary,
        TrangThai: HANDOVER_STATUS.CHO_XAC_NHAN,
      },
      { transaction: t },
    );
  });
  await auditLogService.log(user.maND, 'THEM', 'GiaoCa', row.MaGC, null, { ChenhLech: row.ChenhLech });
  return row;
}

const withPeople = [
  { model: NhanVien, as: 'banGiao', attributes: ['MaNV', 'HoTen', 'ChucVu'] },
  { model: NhanVien, as: 'nhan', attributes: ['MaNV', 'HoTen', 'ChucVu'] },
  { model: CaTruc, as: 'ca' },
];

async function respond(maGC, { hanhDong, ghiChu }, user) {
  const row = await db.transaction(async (t) => {
    const staff = await staffOf(user, t);
    const gc = await GiaoCa.findByPk(maGC, { transaction: t, lock: t.LOCK.UPDATE });
    if (!gc) throw new AppError('HANDOVER_NOT_FOUND', 'Không tìm thấy biên bản', 404);
    if (gc.NguoiNhan !== staff.MaNV) throw new AppError('FORBIDDEN', 'Chỉ người nhận ca mới xác nhận được', 403);
    if (gc.TrangThai !== HANDOVER_STATUS.CHO_XAC_NHAN) throw new AppError('HANDOVER_DONE', 'Biên bản đã được xử lý', 409);
    if (hanhDong === 'SAI_LECH' && !ghiChu?.trim()) throw new AppError('HANDOVER_NOTE_REQUIRED', 'Mô tả sai lệch khi báo', 400);
    await gc.update(
      { TrangThai: hanhDong === 'SAI_LECH' ? HANDOVER_STATUS.SAI_LECH : HANDOVER_STATUS.DA_NHAN, ThoiGianNhan: new Date(), GhiChuNguoiNhan: ghiChu?.trim() || null },
      { transaction: t },
    );
    return gc;
  });
  await auditLogService.log(user.maND, 'SUA', 'GiaoCa', maGC, null, { TrangThai: row.TrangThai });
  return GiaoCa.findByPk(maGC, { include: withPeople });
}

async function list({ tuNgay, denNgay } = {}) {
  const to = denNgay || today();
  const from = tuNgay || addDays(to, -6);
  return GiaoCa.findAll({ where: { Ngay: { [Op.gte]: from, [Op.lte]: to } }, include: withPeople, order: [['Ngay', 'DESC'], ['ThoiGianGui', 'DESC']] });
}

async function pendingForMe(user) {
  const staff = await staffOf(user);
  return GiaoCa.findAll({ where: { NguoiNhan: staff.MaNV, TrangThai: HANDOVER_STATUS.CHO_XAC_NHAN }, include: withPeople, order: [['ThoiGianGui', 'DESC']] });
}

module.exports = { cashByMethod, getSummary, create, respond, list, pendingForMe };
