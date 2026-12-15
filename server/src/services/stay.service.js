// UC15 Nhận phòng, sơ đồ phòng hôm nay; UC17 Ghi nhận dịch vụ trong thời gian lưu trú.
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const codeGenerator = require('../utils/codeGenerator');
const roomService = require('./room.service');
const bookingService = require('./booking.service');
const paymentService = require('./payment.service');
const { sum, multiply } = require('../utils/money');
const { today, addDays, atTime } = require('../utils/date');
const {
  ROOM_STATUS,
  BOOKING_STATUS,
  STAY_STATUS,
  INVOICE_STATUS,
  TRANSACTION_TYPE,
  HOUSEKEEPING_TASK,
} = require('../constants/status');

const { HoSoLuuTru, DatPhong, KhachHang, Phong, LoaiPhong, Homestay, DichVu, SuDungDichVu, HoaDon, LichSuDonPhong } = models;

const ACTIVE_STAY = { [Op.ne]: STAY_STATUS.DA_TRA_PHONG };

const stayInclude = [
  { model: KhachHang, as: 'khachHang', attributes: ['MaKH', 'HoTen', 'SoDienThoai', 'Email', 'CCCD'] },
  {
    model: DatPhong,
    as: 'datPhong',
    attributes: ['MaDP', 'NgayNhan', 'NgayTra', 'SoDem', 'SoNguoiLon', 'SoTreEm', 'DonGia', 'TongTienPhong', 'TienCoc', 'GhiChu'],
  },
  {
    model: Phong,
    as: 'phong',
    attributes: ['MaPhong', 'SoPhong', 'MaLoaiPhong', 'MaTT'],
    include: [
      { model: LoaiPhong, as: 'loaiPhong', attributes: ['TenLoaiPhong'] },
      { model: Homestay, as: 'homestay', attributes: ['TenHomestay', 'GioNhanPhong', 'GioTraPhong'] },
    ],
  },
];

/** Số phút đã quá giờ trả phòng (0 nếu chưa quá). */
function overdueMinutes(ngayTra, gioTraPhong = '12:00', now = new Date()) {
  const due = atTime(ngayTra, gioTraPhong);
  return Math.max(0, Math.floor((now.getTime() - due.getTime()) / 60000));
}

async function servicesTotal(maHoSos) {
  if (!maHoSos.length) return {};
  const rows = await SuDungDichVu.findAll({
    where: { MaHoSo: { [Op.in]: maHoSos }, DaHuy: false },
    attributes: ['MaHoSo', 'ThanhTien'],
  });
  return rows.reduce((acc, r) => ({ ...acc, [r.MaHoSo]: (acc[r.MaHoSo] || 0) + r.ThanhTien }), {});
}

async function latestInvoices(maHoSos) {
  if (!maHoSos.length) return {};
  const rows = await HoaDon.findAll({
    where: { MaHoSo: { [Op.in]: maHoSos }, MaTT: { [Op.ne]: INVOICE_STATUS.DA_HUY } },
    attributes: ['MaHD', 'MaHoSo', 'MaTT', 'ThucThu'],
    order: [['NgayLap', 'ASC']],
  });
  return Object.fromEntries(rows.map((r) => [r.MaHoSo, r.toJSON()]));
}

// ---------- Sơ đồ phòng hôm nay (MH15) và danh sách trả phòng (MH17A) ----------

async function getToday({ ngay } = {}) {
  const day = ngay || today();
  const dayStart = atTime(day, '00:00');
  const dayEnd = atTime(addDays(day, 1), '00:00');

  const [rooms, activeStays, checkedOut, arrivals] = await Promise.all([
    Phong.findAll({
      include: [
        { model: LoaiPhong, as: 'loaiPhong', attributes: ['TenLoaiPhong'] },
        { model: Homestay, as: 'homestay', attributes: ['GioTraPhong', 'TenHomestay'] },
      ],
      order: [['MaHomestay', 'ASC'], ['SoPhong', 'ASC']],
    }),
    HoSoLuuTru.findAll({ where: { TrangThai: ACTIVE_STAY }, include: stayInclude }),
    HoSoLuuTru.findAll({
      where: { TrangThai: STAY_STATUS.DA_TRA_PHONG, GioTraThucTe: { [Op.gte]: dayStart, [Op.lt]: dayEnd } },
      include: stayInclude,
    }),
    DatPhong.findAll({
      where: { MaTT: BOOKING_STATUS.DA_XAC_NHAN, NgayNhan: { [Op.lte]: day }, NgayTra: { [Op.gt]: day } },
      include: [
        { model: KhachHang, as: 'khachHang', attributes: ['HoTen', 'SoDienThoai'] },
        { model: Phong, as: 'phong', attributes: ['MaPhong', 'SoPhong', 'MaTT'] },
      ],
      order: [['NgayNhan', 'ASC']],
    }),
  ]);

  const leaving = activeStays.filter((s) => s.datPhong.NgayTra <= day);
  const departureStays = [...leaving, ...checkedOut];
  const ids = departureStays.map((s) => s.MaHoSo);
  const [svcTotals, invoices, deposits] = await Promise.all([
    servicesTotal(ids),
    latestInvoices(ids),
    Promise.all(departureStays.map((s) => paymentService.getPaidDeposit(s.MaDP))),
  ]);

  const departures = departureStays.map((s, i) => {
    const gioTra = s.phong?.homestay?.GioTraPhong || '12:00';
    return {
      maHoSo: s.MaHoSo,
      maDP: s.MaDP,
      phong: s.phong?.SoPhong,
      maPhong: s.MaPhong,
      khach: s.khachHang?.HoTen,
      soDienThoai: s.khachHang?.SoDienThoai,
      nhanPhong: s.GioNhanThucTe,
      traDuKien: atTime(s.datPhong.NgayTra, gioTra),
      soDem: s.SoDemTinhTien || s.datPhong.SoDem,
      tienCoc: deposits[i],
      dichVu: svcTotals[s.MaHoSo] || 0,
      trangThai: s.TrangThai,
      quaGioPhut: s.TrangThai === STAY_STATUS.DA_TRA_PHONG ? 0 : overdueMinutes(s.datPhong.NgayTra, gioTra),
      ghiChu: s.GhiChu,
      hoaDon: invoices[s.MaHoSo] || null,
    };
  });

  const roomCards = rooms.map((r) => {
    const stay = activeStays.find((s) => s.MaPhong === r.MaPhong);
    const arrival = arrivals.find((a) => a.MaPhong === r.MaPhong);
    const hienThi = r.MaTT === ROOM_STATUS.SAN_SANG && arrival ? ROOM_STATUS.DA_DAT : r.MaTT;
    return {
      maPhong: r.MaPhong,
      soPhong: r.SoPhong,
      tang: r.Tang,
      maHomestay: r.MaHomestay,
      tenHomestay: r.homestay?.TenHomestay,
      loaiPhong: r.loaiPhong?.TenLoaiPhong,
      trangThai: hienThi,
      khach: stay?.khachHang?.HoTen || arrival?.khachHang?.HoTen || null,
      maHoSo: stay?.MaHoSo || null,
      maDP: stay?.MaDP || arrival?.MaDP || null,
      traPhongHomNay: Boolean(stay && stay.datPhong.NgayTra <= day),
    };
  });

  return {
    ngay: day,
    thongKe: {
      khachDen: arrivals.length,
      khachDi: departures.length,
      // Không tính phòng sẵn sàng nhưng có khách đến hôm nay (thẻ hiện "Đã đặt"): khớp với bộ lọc Sẵn sàng
      phongTrong: roomCards.filter((c) => c.trangThai === ROOM_STATUS.SAN_SANG).length,
      tongPhong: rooms.length,
      choDon: rooms.filter((r) => r.MaTT === ROOM_STATUS.CHO_DON).length,
      daTra: departures.filter((d) => d.trangThai === STAY_STATUS.DA_TRA_PHONG).length,
      dangKiemTra: departures.filter((d) => d.trangThai === STAY_STATUS.DANG_KIEM_TRA).length,
      quaGio: departures.filter((d) => d.quaGioPhut > 0).length,
    },
    phong: roomCards,
    khachDen: arrivals.map((a) => ({
      maDP: a.MaDP,
      khach: a.khachHang?.HoTen,
      soDienThoai: a.khachHang?.SoDienThoai,
      phong: a.phong?.SoPhong,
      ngayNhan: a.NgayNhan,
      ngayTra: a.NgayTra,
      soKhach: a.SoNguoiLon + a.SoTreEm,
      treHen: a.NgayNhan < day,
    })),
    khachDi: departures,
  };
}

/** Phòng đang có khách (MH18 chọn phòng để ghi dịch vụ). */
async function getActiveStays({ q } = {}) {
  const stays = await HoSoLuuTru.findAll({ where: { TrangThai: ACTIVE_STAY }, include: stayInclude });
  const list = stays
    .map((s) => ({ maHoSo: s.MaHoSo, maPhong: s.MaPhong, phong: s.phong?.SoPhong, khach: s.khachHang?.HoTen, trangThai: s.TrangThai }))
    .sort((a, b) => a.phong.localeCompare(b.phong));
  if (!q) return list;
  const key = q.toLowerCase();
  return list.filter((s) => s.phong.toLowerCase().includes(key) || (s.khach || '').toLowerCase().includes(key));
}

async function findStay(maHoSo, t = null, lock = false) {
  const stay = await HoSoLuuTru.findByPk(maHoSo, { transaction: t, lock: lock && t ? t.LOCK.UPDATE : undefined });
  if (!stay) throw new AppError('STAY_NOT_FOUND', 'Không tìm thấy hồ sơ lưu trú', 404);
  return stay;
}

/** Hồ sơ lưu trú đầy đủ cho màn trả phòng (MH17B). */
async function getStay(maHoSo) {
  const stay = await HoSoLuuTru.findByPk(maHoSo, { include: stayInclude });
  if (!stay) throw new AppError('STAY_NOT_FOUND', 'Không tìm thấy hồ sơ lưu trú', 404);

  const [dichVus, kiemTras, hoaDon, tienCocDaThu, cocGiaoDich] = await Promise.all([
    SuDungDichVu.findAll({
      where: { MaHoSo: maHoSo, DaHuy: false },
      include: [{ model: DichVu, as: 'dichVu', attributes: ['TenDV', 'DonViTinh', 'NhomDV'] }],
      order: [['ThoiGian', 'ASC']],
    }),
    LichSuDonPhong.findAll({
      where: { MaHoSo: maHoSo, LoaiCongViec: HOUSEKEEPING_TASK.KIEM_TRA_TRA_PHONG },
      order: [['ThoiGianYeuCau', 'DESC']],
    }),
    HoaDon.findOne({ where: { MaHoSo: maHoSo, MaTT: { [Op.ne]: INVOICE_STATUS.DA_HUY } }, order: [['NgayLap', 'DESC']] }),
    paymentService.getPaidDeposit(stay.MaDP),
    models.GiaoDichThanhToan.findOne({ where: { MaDP: stay.MaDP, MaLoaiGD: TRANSACTION_TYPE.THU_COC }, order: [['ThoiGian', 'DESC']] }),
  ]);

  const gioTra = stay.phong?.homestay?.GioTraPhong || '12:00';
  return {
    ...stay.toJSON(),
    dichVus,
    tongDichVu: sum(dichVus, (d) => d.ThanhTien),
    kiemTra: kiemTras[0] || null,
    lichSuKiemTra: kiemTras,
    hoaDon,
    tienCocDaThu,
    phuongThucCoc: cocGiaoDich?.MaPT || null,
    traDuKien: atTime(stay.datPhong.NgayTra, gioTra),
    quaGioPhut: stay.TrangThai === STAY_STATUS.DA_TRA_PHONG ? 0 : overdueMinutes(stay.datPhong.NgayTra, gioTra),
  };
}

// ---------- UC15 Nhận phòng ----------

/** Phòng cùng loại, đang sẵn sàng và trống suốt thời gian của đơn (gợi ý khi phòng đặt chưa sẵn sàng). */
async function getRoomSuggestions(maDP) {
  const booking = await DatPhong.findByPk(maDP, { include: [{ model: Phong, as: 'phong' }] });
  if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
  const candidates = await Phong.findAll({
    where: {
      MaLoaiPhong: booking.phong.MaLoaiPhong,
      MaTT: ROOM_STATUS.SAN_SANG,
      SucChua: { [Op.gte]: booking.SoNguoiLon + booking.SoTreEm },
    },
    order: [['SoPhong', 'ASC']],
  });
  const result = [];
  for (const room of candidates) {
    if (await roomService.isRoomAvailable(room.MaPhong, booking.NgayNhan, booking.NgayTra, maDP)) result.push(room);
  }
  return result;
}

/**
 * Nhận phòng: đối chiếu giấy tờ, đủ tiền cọc, phòng thực tế sẵn sàng.
 * Tạo hồ sơ lưu trú, phòng → Đang có khách, đơn → Đang lưu trú (trong một transaction).
 */
async function checkIn({ maDP, cccd, daDoiChieu, daNhanCoc, maPhong, thuCoc }, user) {
  const stay = await db.transaction(async (t) => {
    const booking = await DatPhong.findByPk(maDP, { transaction: t, lock: t.LOCK.UPDATE });
    if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
    if (booking.MaTT !== BOOKING_STATUS.DA_XAC_NHAN) {
      throw new AppError('BOOKING_INVALID_STATUS', 'Chỉ nhận phòng cho đơn đã xác nhận', 409);
    }
    const day = today();
    if (booking.NgayNhan > day) throw new AppError('CHECKIN_TOO_EARLY', 'Chưa tới ngày nhận phòng của đơn này', 409);
    if (booking.NgayTra <= day) throw new AppError('CHECKIN_EXPIRED', 'Đơn đã quá ngày trả phòng', 409);
    if (!daDoiChieu) throw new AppError('CHECKIN_ID_NOT_VERIFIED', 'Chưa đối chiếu giấy tờ của khách', 422);

    // Tiền cọc: thu thêm phần còn thiếu nếu lễ tân nhập
    let paid = await paymentService.getPaidDeposit(maDP, t);
    if (thuCoc?.soTien > 0) {
      await paymentService.recordTransaction(
        { maDP, loai: TRANSACTION_TYPE.THU_COC, maPT: thuCoc.maPT, soTien: thuCoc.soTien, noiDung: `Cọc ${maDP} khi nhận phòng`, nguoiThu: user.maND },
        t,
      );
      paid += thuCoc.soTien;
    }
    if (paid < booking.TienCoc) {
      throw new AppError('DEPOSIT_NOT_PAID', `Khách còn thiếu ${(booking.TienCoc - paid).toLocaleString('vi-VN')} đ tiền cọc`, 422);
    }
    if (!daNhanCoc) throw new AppError('DEPOSIT_NOT_CONFIRMED', 'Chưa xác nhận đã nhận tiền cọc', 422);

    // Phòng thực tế: đổi phòng nếu lễ tân chọn phòng khác
    const targetRoom = Number(maPhong) || booking.MaPhong;
    if (targetRoom !== booking.MaPhong) await bookingService.changeRoom(maDP, targetRoom, user, t);
    const room = await Phong.findByPk(targetRoom, { transaction: t, lock: t.LOCK.UPDATE });
    if (room.MaTT !== ROOM_STATUS.SAN_SANG) {
      throw new AppError('ROOM_NOT_READY', `Phòng ${room.SoPhong} chưa sẵn sàng (${room.MaTT}), chọn phòng khác cùng loại`, 409);
    }

    const customer = await KhachHang.findByPk(booking.MaKH, { transaction: t });
    if (customer && !customer.CCCD) await customer.update({ CCCD: cccd }, { transaction: t });

    const created = await HoSoLuuTru.create(
      {
        MaHoSo: await codeGenerator.generate(HoSoLuuTru, 'MaHoSo', 'HS', t),
        MaDP: maDP,
        MaPhong: targetRoom,
        MaKH: booking.MaKH,
        GioNhanThucTe: new Date(),
        CCCDDoiChieu: cccd,
        NguoiNhanPhong: user.maND,
        TrangThai: STAY_STATUS.DANG_LUU_TRU,
      },
      { transaction: t },
    );
    await roomService.changeStatus(targetRoom, ROOM_STATUS.DANG_CO_KHACH, t);
    await bookingService.changeStatus(maDP, BOOKING_STATUS.DANG_O, t);
    return created;
  });

  await auditLogService.log(user.maND, 'THEM', 'HoSoLuuTru', stay.MaHoSo, null, stay.toJSON());
  return getStay(stay.MaHoSo);
}

// ---------- UC17 Ghi nhận dịch vụ ----------

async function assertStayOpen(stay, t) {
  if (stay.TrangThai === STAY_STATUS.DA_TRA_PHONG) {
    const room = await Phong.findByPk(stay.MaPhong, { transaction: t });
    throw new AppError('STAY_NOT_ACTIVE', `Phòng ${room?.SoPhong || ''} không có khách đang lưu trú`, 409);
  }
  const paidInvoice = await HoaDon.count({ where: { MaHoSo: stay.MaHoSo, MaTT: INVOICE_STATUS.DA_THANH_TOAN }, transaction: t });
  if (paidInvoice) throw new AppError('INVOICE_ALREADY_PAID', 'Hóa đơn đã thanh toán, không ghi thêm dịch vụ', 409);
}

/** Ghi các dịch vụ cho một hồ sơ. Dùng trong transaction của bên gọi (ví dụ minibar khi kiểm tra phòng). */
async function addServiceLines(stay, items, user, t, thoiGian = new Date()) {
  const created = [];
  for (const item of items) {
    const service = await DichVu.findByPk(item.maDV, { transaction: t });
    if (!service) throw new AppError('SERVICE_NOT_FOUND', 'Không tìm thấy dịch vụ', 404);
    if (!service.DangCungCap) throw new AppError('SERVICE_INACTIVE', `Dịch vụ ${service.TenDV} đã ngừng cung cấp`, 409);
    created.push(
      await SuDungDichVu.create(
        {
          MaHoSo: stay.MaHoSo,
          MaDV: service.MaDV,
          SoLuong: item.soLuong,
          DonGia: service.DonGia,
          ThanhTien: multiply(service.DonGia, item.soLuong),
          GhiChu: item.ghiChu || null,
          ThoiGian: thoiGian,
          NguoiGhi: user.maND,
        },
        { transaction: t },
      ),
    );
  }
  return created;
}

async function recordServices(maHoSo, { items, thoiGian }, user) {
  const lines = await db.transaction(async (t) => {
    const stay = await findStay(maHoSo, t, true);
    await assertStayOpen(stay, t);
    return addServiceLines(stay, items, user, t, thoiGian ? new Date(thoiGian) : new Date());
  });
  await auditLogService.log(user.maND, 'THEM', 'SuDungDichVu', lines.map((l) => l.MaSD).join(','), null, { maHoSo, soDong: lines.length });
  return { soDong: lines.length, tongTien: sum(lines, (l) => l.ThanhTien), dong: lines };
}

/** Dịch vụ đã ghi trong ngày (tab "Đã ghi trong ca" của MH18). */
async function listServiceUsages({ ngay, chiCuaToi }, user) {
  const day = ngay || today();
  const where = { ThoiGian: { [Op.gte]: atTime(day, '00:00'), [Op.lt]: atTime(addDays(day, 1), '00:00') } };
  if (String(chiCuaToi) === 'true') where.NguoiGhi = user.maND;
  const rows = await SuDungDichVu.findAll({
    where,
    include: [
      { model: DichVu, as: 'dichVu', attributes: ['TenDV', 'DonViTinh'] },
      {
        model: HoSoLuuTru,
        as: 'hoSo',
        attributes: ['MaHoSo', 'TrangThai'],
        include: [
          { model: Phong, as: 'phong', attributes: ['SoPhong'] },
          { model: KhachHang, as: 'khachHang', attributes: ['HoTen'] },
        ],
      },
    ],
    order: [['ThoiGian', 'DESC']],
  });
  const active = rows.filter((r) => !r.DaHuy);
  return { dong: rows, tongCa: sum(active, (r) => r.ThanhTien) };
}

async function updateServiceUsage(maSD, { soLuong, ghiChu }, user) {
  return db.transaction(async (t) => {
    const line = await SuDungDichVu.findByPk(maSD, { transaction: t, lock: t.LOCK.UPDATE });
    if (!line || line.DaHuy) throw new AppError('USAGE_NOT_FOUND', 'Không tìm thấy dòng dịch vụ', 404);
    await assertStayOpen(await findStay(line.MaHoSo, t), t);
    const before = line.toJSON();
    const patch = {};
    if (soLuong !== undefined) Object.assign(patch, { SoLuong: soLuong, ThanhTien: multiply(line.DonGia, soLuong) });
    if (ghiChu !== undefined) patch.GhiChu = ghiChu;
    await line.update(patch, { transaction: t });
    await auditLogService.log(user.maND, 'SUA', 'SuDungDichVu', maSD, before, line.toJSON());
    return line;
  });
}

async function cancelServiceUsage(maSD, user) {
  return db.transaction(async (t) => {
    const line = await SuDungDichVu.findByPk(maSD, { transaction: t, lock: t.LOCK.UPDATE });
    if (!line || line.DaHuy) throw new AppError('USAGE_NOT_FOUND', 'Không tìm thấy dòng dịch vụ', 404);
    await assertStayOpen(await findStay(line.MaHoSo, t), t);
    await line.update({ DaHuy: true }, { transaction: t });
    await auditLogService.log(user.maND, 'XOA', 'SuDungDichVu', maSD, line.toJSON(), null);
    return line;
  });
}

module.exports = {
  overdueMinutes,
  getToday,
  getActiveStays,
  findStay,
  getStay,
  getRoomSuggestions,
  checkIn,
  addServiceLines,
  recordServices,
  listServiceUsages,
  updateServiceUsage,
  cancelServiceUsage,
};
