// UC12 – Loại phòng, phòng, lịch phòng; UC07 – Kiểm tra phòng trống.
// Hàm cung cấp cho người khác: isRoomAvailable(), changeStatus().
const { Op } = require('sequelize');
const db = require('../config/db');
const { Phong, LoaiPhong, DatPhong, KhachHang, Homestay } = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const approvalService = require('./approval.service');
const { isDateString, nightsBetween, addDays, today } = require('../utils/date');
const { ROOM_STATUS, ROOM_TRANSITIONS, ACTIVE_BOOKING_STATUSES, BOOKING_STATUS, APPROVAL_TYPE } = require('../constants/status');

const MAX_NIGHTS = 30;

/** Hai khoảng [nhận, trả) giao nhau? Ngày trả của đơn này trùng ngày nhận của đơn kia thì KHÔNG giao. */
function isOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function assertDateRange(ngayNhan, ngayTra) {
  if (!isDateString(ngayNhan) || !isDateString(ngayTra)) {
    throw new AppError('INVALID_DATE', 'Ngày không hợp lệ (định dạng YYYY-MM-DD)', 400);
  }
  if (ngayTra <= ngayNhan) throw new AppError('INVALID_DATE_RANGE', 'Ngày trả phải sau ngày nhận', 400);
  if (nightsBetween(ngayNhan, ngayTra) > MAX_NIGHTS) {
    throw new AppError('INVALID_DATE_RANGE', `Mỗi đơn đặt tối đa ${MAX_NIGHTS} đêm`, 400);
  }
}

function overlapWhere(ngayNhan, ngayTra, excludeMaDP) {
  const where = {
    MaTT: { [Op.in]: ACTIVE_BOOKING_STATUSES },
    NgayNhan: { [Op.lt]: ngayTra },
    NgayTra: { [Op.gt]: ngayNhan },
  };
  if (excludeMaDP) where.MaDP = { [Op.ne]: excludeMaDP };
  return where;
}

/** Các đơn còn hiệu lực đang chiếm phòng trong khoảng ngày. */
async function findConflicts(maPhong, ngayNhan, ngayTra, excludeMaDP = null, t = null) {
  return DatPhong.findAll({
    where: { MaPhong: maPhong, ...overlapWhere(ngayNhan, ngayTra, excludeMaDP) },
    attributes: ['MaDP', 'NgayNhan', 'NgayTra', 'MaTT'],
    transaction: t,
  });
}

/**
 * Phòng còn trống suốt [ngayNhan, ngayTra)?
 * excludeMaDP: bỏ qua chính đơn đang xét (khi xác nhận, đổi phòng). t: transaction của bên gọi.
 */
async function isRoomAvailable(maPhong, ngayNhan, ngayTra, excludeMaDP = null, t = null) {
  const count = await DatPhong.count({
    where: { MaPhong: maPhong, ...overlapWhere(ngayNhan, ngayTra, excludeMaDP) },
    transaction: t,
  });
  return count === 0;
}

/** Đổi trạng thái phòng theo bảng ROOM_TRANSITIONS. Nhân dùng khi nhận/trả/dọn phòng. */
async function changeStatus(maPhong, trangThaiMoi, t = null) {
  const room = await Phong.findByPk(maPhong, { transaction: t, lock: t ? t.LOCK.UPDATE : undefined });
  if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
  if (room.MaTT === trangThaiMoi) return room;
  const allowed = ROOM_TRANSITIONS[room.MaTT] || [];
  if (!allowed.includes(trangThaiMoi)) {
    throw new AppError(
      'ROOM_INVALID_TRANSITION',
      `Phòng ${room.SoPhong} không thể chuyển từ ${room.MaTT} sang ${trangThaiMoi}`,
      409,
    );
  }
  await room.update({ MaTT: trangThaiMoi }, { transaction: t });
  return room;
}

/** Quản lý đổi trạng thái tay: chỉ Sẵn sàng / Bảo trì / Chờ dọn, không đụng phòng đang có khách. */
async function setStatusByManager(maPhong, trangThai, user) {
  const manual = [ROOM_STATUS.SAN_SANG, ROOM_STATUS.BAO_TRI, ROOM_STATUS.CHO_DON];
  if (!manual.includes(trangThai)) {
    throw new AppError('ROOM_INVALID_TRANSITION', 'Trạng thái này chỉ đổi qua nghiệp vụ nhận/trả/dọn phòng', 409);
  }
  return db.transaction(async (t) => {
    const room = await Phong.findByPk(maPhong, { transaction: t });
    if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
    if (room.MaTT === ROOM_STATUS.DANG_CO_KHACH) {
      throw new AppError('ROOM_OCCUPIED', `Phòng ${room.SoPhong} đang có khách`, 409);
    }
    const before = room.MaTT;
    const updated = await changeStatus(maPhong, trangThai, t);
    await auditLogService.log(user.maND, 'SUA', 'Phong', maPhong, { MaTT: before }, { MaTT: trangThai });
    return updated;
  });
}

// ---------- Loại phòng ----------

async function listRoomTypes({ maHomestay } = {}) {
  const where = maHomestay ? { MaHomestay: maHomestay } : {};
  const types = await LoaiPhong.findAll({
    where,
    include: [
      { model: Phong, as: 'phongs', attributes: ['MaPhong', 'MaTT'] },
      { model: Homestay, as: 'homestay', attributes: ['MaHomestay', 'TenHomestay'] }, // nhiều homestay có loại phòng trùng tên
    ],
    order: [['GiaCoBan', 'ASC']],
  });
  return types.map((type) => {
    const json = type.toJSON();
    const rooms = json.phongs || [];
    delete json.phongs;
    return {
      ...json,
      soPhong: rooms.length,
      soPhongSanSang: rooms.filter((r) => r.MaTT === ROOM_STATUS.SAN_SANG).length,
    };
  });
}

function typeRow(data) {
  const row = {};
  const map = {
    maHomestay: 'MaHomestay',
    tenLoaiPhong: 'TenLoaiPhong',
    sucChua: 'SucChua',
    giaCoBan: 'GiaCoBan',
    dienTich: 'DienTich',
    loaiGiuong: 'LoaiGiuong',
    tienNghi: 'TienNghi',
    hinhAnh: 'HinhAnh',
    moTa: 'MoTa',
  };
  Object.entries(map).forEach(([k, c]) => {
    if (data[k] !== undefined) row[c] = data[k];
  });
  return row;
}

async function createRoomType(data, user) {
  const type = await LoaiPhong.create(typeRow(data));
  await auditLogService.log(user.maND, 'THEM', 'LoaiPhong', type.MaLoaiPhong, null, type.toJSON());
  return type;
}

async function updateRoomType(id, data, user) {
  const type = await LoaiPhong.findByPk(id);
  if (!type) throw new AppError('ROOM_TYPE_NOT_FOUND', 'Không tìm thấy loại phòng', 404);
  const before = type.toJSON();
  await type.update(typeRow(data));
  await auditLogService.log(user.maND, 'SUA', 'LoaiPhong', id, before, type.toJSON());
  return type;
}

// Lễ tân đề xuất đổi giá phòng ở MH22, chủ homestay duyệt thì áp giá mới (cùng transaction duyệt).
// Giá khách trả lấy theo Phong.GiaPhong, nên đổi cả các phòng đang theo giá của loại phòng;
// phòng được đặt giá riêng giữ nguyên. Đơn đã đặt giữ đơn giá lúc đặt (ChiTietDatPhong.DonGia).
approvalService.onApproved(APPROVAL_TYPE.DOI_CHINH_SACH_GIA, async (yeuCau, t) => {
  const type = await LoaiPhong.findByPk(Number(yeuCau.maThamChieu), { transaction: t, lock: t.LOCK.UPDATE });
  if (!type) throw new AppError('ROOM_TYPE_NOT_FOUND', 'Không tìm thấy loại phòng', 404);
  const giaCu = type.GiaCoBan;
  const giaMoi = Number(yeuCau.soTien);
  await type.update({ GiaCoBan: giaMoi }, { transaction: t });
  const [soPhong] = await Phong.update(
    { GiaPhong: giaMoi },
    { where: { MaLoaiPhong: type.MaLoaiPhong, GiaPhong: giaCu }, transaction: t },
  );
  await auditLogService.log(yeuCau.nguoiDuyet, 'SUA', 'LoaiPhong', type.MaLoaiPhong,
    { GiaCoBan: giaCu }, { GiaCoBan: giaMoi, soPhongApGia: soPhong, maYC: yeuCau.maYC }, { t });
});

async function deleteRoomType(id, user) {
  const type = await LoaiPhong.findByPk(id);
  if (!type) throw new AppError('ROOM_TYPE_NOT_FOUND', 'Không tìm thấy loại phòng', 404);
  const roomCount = await Phong.count({ where: { MaLoaiPhong: id } });
  if (roomCount > 0) {
    throw new AppError('ROOM_TYPE_IN_USE', `Không thể xóa – còn ${roomCount} phòng thuộc loại này`, 409);
  }
  await type.destroy();
  await auditLogService.log(user.maND, 'XOA', 'LoaiPhong', id, type.toJSON(), null);
}

// ---------- Phòng ----------

async function listRooms({ maHomestay, maLoaiPhong, trangThai, q } = {}) {
  const where = {};
  if (maHomestay) where.MaHomestay = maHomestay;
  if (maLoaiPhong) where.MaLoaiPhong = maLoaiPhong;
  if (trangThai) where.MaTT = trangThai;
  if (q) where.SoPhong = { [Op.like]: `%${q}%` };
  // Có nhiều homestay nên số phòng có thể trùng (mỗi nơi đều có P101): trả kèm tên homestay
  return Phong.findAll({
    where,
    include: [
      { model: LoaiPhong, as: 'loaiPhong', attributes: ['MaLoaiPhong', 'TenLoaiPhong'] },
      { model: Homestay, as: 'homestay', attributes: ['MaHomestay', 'TenHomestay'] },
    ],
    order: [['MaHomestay', 'ASC'], ['SoPhong', 'ASC']],
  });
}

async function getRoom(id, t = null) {
  const room = await Phong.findByPk(id, {
    include: [{ model: LoaiPhong, as: 'loaiPhong' }],
    transaction: t,
  });
  if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
  return room;
}

async function createRoom(data, user) {
  const type = await LoaiPhong.findByPk(data.maLoaiPhong);
  if (!type) throw new AppError('ROOM_TYPE_NOT_FOUND', 'Không tìm thấy loại phòng', 404);
  const duplicated = await Phong.count({ where: { MaHomestay: type.MaHomestay, SoPhong: data.soPhong } });
  if (duplicated) throw new AppError('ROOM_CODE_EXISTS', `Mã phòng ${data.soPhong} đã tồn tại`, 409);

  const room = await Phong.create({
    SoPhong: data.soPhong,
    MaHomestay: type.MaHomestay,
    MaLoaiPhong: type.MaLoaiPhong,
    Tang: data.tang ?? (Number(String(data.soPhong).replace(/\D/g, '').charAt(0)) || 1),
    SucChua: data.sucChua ?? type.SucChua,
    GiaPhong: data.giaPhong ?? type.GiaCoBan,
    MoTa: data.moTa,
    MaTT: ROOM_STATUS.SAN_SANG,
  });
  await auditLogService.log(user.maND, 'THEM', 'Phong', room.MaPhong, null, room.toJSON());
  return room;
}

async function updateRoom(id, data, user) {
  const room = await Phong.findByPk(id);
  if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
  if (data.soPhong && data.soPhong !== room.SoPhong) {
    const duplicated = await Phong.count({ where: { MaHomestay: room.MaHomestay, SoPhong: data.soPhong } });
    if (duplicated) throw new AppError('ROOM_CODE_EXISTS', `Mã phòng ${data.soPhong} đã tồn tại`, 409);
  }
  if (data.maLoaiPhong && !(await LoaiPhong.findByPk(data.maLoaiPhong))) {
    throw new AppError('ROOM_TYPE_NOT_FOUND', 'Không tìm thấy loại phòng', 404);
  }
  const before = room.toJSON();
  const map = { soPhong: 'SoPhong', maLoaiPhong: 'MaLoaiPhong', tang: 'Tang', sucChua: 'SucChua', giaPhong: 'GiaPhong', moTa: 'MoTa' };
  const row = {};
  Object.entries(map).forEach(([k, c]) => {
    if (data[k] !== undefined) row[c] = data[k];
  });
  await room.update(row);
  await auditLogService.log(user.maND, 'SUA', 'Phong', id, before, room.toJSON());
  return room;
}

/**
 * UC07: phòng trống cho khoảng ngày. Bỏ phòng đang bảo trì và phòng không đủ sức chứa.
 * Trả kèm số đêm và tổng tiền tạm tính cho từng phòng.
 */
async function getAvailability({ ngayNhan, ngayTra, soKhach, maHomestay, maLoaiPhong }) {
  assertDateRange(ngayNhan, ngayTra);
  if (ngayNhan < today()) throw new AppError('INVALID_DATE_RANGE', 'Ngày nhận phải từ hôm nay trở đi', 400);

  const where = { MaTT: { [Op.ne]: ROOM_STATUS.BAO_TRI } };
  if (maHomestay) where.MaHomestay = maHomestay;
  if (maLoaiPhong) where.MaLoaiPhong = maLoaiPhong;
  if (soKhach) where.SucChua = { [Op.gte]: soKhach };

  const rooms = await Phong.findAll({
    where,
    include: [
      { model: LoaiPhong, as: 'loaiPhong' },
      { model: Homestay, as: 'homestay', attributes: ['MaHomestay', 'TenHomestay', 'GioNhanPhong', 'GioTraPhong'] },
    ],
    order: [['GiaPhong', 'ASC'], ['SoPhong', 'ASC']],
  });
  if (!rooms.length) return [];

  const busy = await DatPhong.findAll({
    where: { MaPhong: { [Op.in]: rooms.map((r) => r.MaPhong) }, ...overlapWhere(ngayNhan, ngayTra) },
    attributes: ['MaPhong'],
  });
  const busyIds = new Set(busy.map((b) => b.MaPhong));
  const soDem = nightsBetween(ngayNhan, ngayTra);

  return rooms
    .filter((room) => !busyIds.has(room.MaPhong))
    .map((room) => ({ ...room.toJSON(), soDem, tamTinh: room.GiaPhong * soDem }));
}

/** Lịch phòng: mỗi phòng một hàng, các đơn (trừ đơn đã hủy) giao với [tuNgay, tuNgay + soNgay). */
async function getCalendar({ tuNgay, soNgay = 14, maHomestay }) {
  const from = tuNgay || today();
  if (!isDateString(from)) throw new AppError('INVALID_DATE', 'Ngày không hợp lệ', 400);
  const to = addDays(from, soNgay);

  const roomWhere = maHomestay ? { MaHomestay: maHomestay } : {};
  const rooms = await Phong.findAll({
    where: roomWhere,
    include: [
      { model: LoaiPhong, as: 'loaiPhong', attributes: ['TenLoaiPhong'] },
      { model: Homestay, as: 'homestay', attributes: ['TenHomestay'] },
    ],
    order: [['MaHomestay', 'ASC'], ['SoPhong', 'ASC']],
  });
  const bookings = await DatPhong.findAll({
    where: {
      MaPhong: { [Op.in]: rooms.map((r) => r.MaPhong) },
      MaTT: { [Op.ne]: BOOKING_STATUS.DA_HUY },
      NgayNhan: { [Op.lt]: to },
      NgayTra: { [Op.gt]: from },
    },
    include: [{ model: KhachHang, as: 'khachHang', attributes: ['HoTen', 'SoDienThoai'] }],
    order: [['NgayNhan', 'ASC']],
  });

  return {
    tuNgay: from,
    denNgay: to,
    rooms: rooms.map((room) => ({
      ...room.toJSON(),
      bookings: bookings.filter((b) => b.MaPhong === room.MaPhong).map((b) => b.toJSON()),
    })),
  };
}

module.exports = {
  isOverlap,
  assertDateRange,
  findConflicts,
  isRoomAvailable,
  changeStatus,
  setStatusByManager,
  listRoomTypes,
  createRoomType,
  updateRoomType,
  deleteRoomType,
  listRooms,
  getRoom,
  createRoom,
  updateRoom,
  getAvailability,
  getCalendar,
};
