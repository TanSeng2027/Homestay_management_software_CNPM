// UC08 Đặt phòng, UC13 Xác nhận đặt phòng, UC10 Hủy đặt phòng.
// Hàm cung cấp cho người khác: changeStatus() (Nhân: DANG_O, HOAN_TAT), changeRoom() (Nhân: đổi phòng khi nhận).
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const paramService = require('./param.service');
const codeGenerator = require('../utils/codeGenerator');
const roomService = require('./room.service');
const customerService = require('./customer.service');
const { today, nightsBetween, atTime } = require('../utils/date');
const {
  BOOKING_STATUS,
  BOOKING_TRANSITIONS,
  BOOKING_SOURCE,
  ROOM_STATUS,
  HOMESTAY_STATUS,
} = require('../constants/status');

const { DatPhong, KhachHang, Phong, LoaiPhong, Homestay, LyDoHuy } = models;

const CUSTOMER_ROLE = 'KHACH_HANG';
const DEFAULT_DEPOSIT_PERCENT = 50; // TS_DP01
const DEFAULT_FREE_CANCEL_HOURS = 24; // TS_DP02
const CANCELLABLE = [BOOKING_STATUS.CHO_XAC_NHAN, BOOKING_STATUS.DA_XAC_NHAN];

// Nạp lúc gọi để tránh vòng lặp require giữa các module
const paymentService = () => require('./payment.service');
const approvalService = () => require('./approval.service');

const isCustomer = (user) => user.vaiTro === CUSTOMER_ROLE;

// ---------- Hàm thuần (có kiểm thử) ----------

/** Số đêm, tổng tiền phòng và tiền cọc tối thiểu (làm tròn lên tới 1.000 đ). */
function calcBookingAmounts({ ngayNhan, ngayTra, donGia, tyLeCoc }) {
  const soDem = nightsBetween(ngayNhan, ngayTra);
  const tongTienPhong = soDem * donGia;
  const tienCoc = Math.ceil((tongTienPhong * tyLeCoc) / 100 / 1000) * 1000;
  return { soDem, tongTienPhong, tienCoc: Math.min(tienCoc, tongTienPhong) };
}

function assertGuests({ soNguoiLon, soTreEm = 0, sucChua }) {
  if (!(soNguoiLon >= 1)) throw new AppError('BOOKING_NO_ADULT', 'Cần ít nhất 1 người lớn', 400);
  if (soNguoiLon + soTreEm > sucChua) {
    throw new AppError('BOOKING_OVER_CAPACITY', `Tổng số khách vượt sức chứa phòng (tối đa ${sucChua})`, 422);
  }
}

function assertTransition(from, to) {
  if (!(BOOKING_TRANSITIONS[from] || []).includes(to)) {
    throw new AppError('BOOKING_INVALID_STATUS', `Không thể chuyển đơn từ ${from} sang ${to}`, 409);
  }
}

/**
 * Tiền hoàn khi khách hủy: hủy trước giờ nhận phòng ít nhất `soGioMienPhi` giờ thì hoàn 100% cọc, trễ hơn không hoàn.
 * gioNhanPhong: 'HH:mm' của homestay. now: mốc hủy (Date).
 */
function calcRefund({ tienCocDaThu, ngayNhan, gioNhanPhong = '14:00', soGioMienPhi = DEFAULT_FREE_CANCEL_HOURS, now = new Date() }) {
  const checkInAt = atTime(ngayNhan, gioNhanPhong);
  const hanHuyMienPhi = new Date(checkInAt.getTime() - soGioMienPhi * 3600 * 1000);
  const duocHoan = now.getTime() <= hanHuyMienPhi.getTime();
  return { hanHuyMienPhi, duocHoan, tienHoan: duocHoan ? Math.max(0, tienCocDaThu) : 0 };
}

// ---------- Truy vấn dùng chung ----------

const detailInclude = [
  { model: KhachHang, as: 'khachHang' },
  {
    model: Phong,
    as: 'phong',
    include: [
      { model: LoaiPhong, as: 'loaiPhong', attributes: ['MaLoaiPhong', 'TenLoaiPhong', 'TienNghi'] },
      { model: Homestay, as: 'homestay', attributes: ['MaHomestay', 'TenHomestay', 'DiaChi', 'Hotline', 'GioNhanPhong', 'GioTraPhong', 'HinhAnh'] },
    ],
  },
  { model: LyDoHuy, as: 'lyDoHuy' },
];

async function lockBooking(maDP, t) {
  const booking = await DatPhong.findByPk(maDP, { transaction: t, lock: t.LOCK.UPDATE });
  if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
  return booking;
}

async function assertOwner(booking, user, t = null) {
  if (!isCustomer(user)) return;
  const customer = await customerService.findByUser(user.maND, t);
  if (!customer || customer.MaKH !== booking.MaKH) {
    throw new AppError('FORBIDDEN', 'Bạn không có quyền xem đơn này', 403);
  }
}

async function depositPercent() {
  const value = Number(await paramService.get('TS_DP01'));
  return value > 0 ? value : DEFAULT_DEPOSIT_PERCENT;
}

async function freeCancelHours() {
  const value = Number(await paramService.get('TS_DP02'));
  return value >= 0 && !Number.isNaN(value) ? value : DEFAULT_FREE_CANCEL_HOURS;
}

// ---------- UC08 Đặt phòng ----------

/**
 * Khách đặt trên web: đơn ở trạng thái Chờ xác nhận, nộp cọc ở MH09.
 * Lễ tân đặt tại quầy: phải thu cọc ngay (>= mức tối thiểu), đơn được xác nhận luôn.
 */
async function createBooking(data, user) {
  const walkIn = !isCustomer(user);

  const booking = await db.transaction(async (t) => {
    // Khóa dòng phòng để hai đơn cùng phòng không được tạo song song
    const room = await Phong.findByPk(data.maPhong, {
      transaction: t,
      lock: t.LOCK.UPDATE,
      include: [{ model: Homestay, as: 'homestay', attributes: ['TrangThaiDuyet'] }],
    });
    if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
    if (!walkIn && room.homestay?.TrangThaiDuyet !== HOMESTAY_STATUS.DA_DUYET) {
      throw new AppError('HOMESTAY_NOT_APPROVED', 'Homestay chưa được duyệt, chưa nhận đặt phòng', 409);
    }

    roomService.assertDateRange(data.ngayNhan, data.ngayTra);
    if (data.ngayNhan < today()) throw new AppError('INVALID_DATE_RANGE', 'Ngày nhận phải từ hôm nay trở đi', 400);
    if (room.MaTT === ROOM_STATUS.BAO_TRI) throw new AppError('ROOM_MAINTENANCE', `Phòng ${room.SoPhong} đang bảo trì`, 409);
    assertGuests({ soNguoiLon: data.soNguoiLon, soTreEm: data.soTreEm || 0, sucChua: room.SucChua });

    const free = await roomService.isRoomAvailable(room.MaPhong, data.ngayNhan, data.ngayTra, null, t);
    if (!free) {
      throw new AppError('ROOM_NOT_AVAILABLE', `Phòng ${room.SoPhong} đã có khách đặt trong khoảng ngày này`, 409);
    }

    if (walkIn && !data.khach?.cccd && !data.maKH) {
      throw new AppError('CUSTOMER_ID_REQUIRED', 'Đặt tại quầy cần CCCD/hộ chiếu của khách', 400);
    }
    const customer = walkIn
      ? await customerService.findOrCreateWalkIn({ maKH: data.maKH, khach: data.khach }, t)
      : await customerService.findOrCreateForUser(user, data.khach || {}, t);

    const amounts = calcBookingAmounts({
      ngayNhan: data.ngayNhan,
      ngayTra: data.ngayTra,
      donGia: room.GiaPhong,
      tyLeCoc: await depositPercent(),
    });

    if (walkIn) {
      const soTien = data.thuCoc?.soTien || 0;
      if (soTien < amounts.tienCoc) {
        throw new AppError('DEPOSIT_TOO_LOW', `Tiền cọc thấp hơn mức tối thiểu ${amounts.tienCoc.toLocaleString('vi-VN')} đ`, 422);
      }
      if (soTien > amounts.tongTienPhong) {
        throw new AppError('DEPOSIT_TOO_HIGH', 'Tiền cọc không được lớn hơn tổng tiền phòng', 422);
      }
    }

    const created = await DatPhong.create(
      {
        MaDP: await codeGenerator.generate(DatPhong, 'MaDP', 'DP', t),
        MaKH: customer.MaKH,
        MaPhong: room.MaPhong,
        NgayNhan: data.ngayNhan,
        NgayTra: data.ngayTra,
        SoDem: amounts.soDem,
        SoNguoiLon: data.soNguoiLon,
        SoTreEm: data.soTreEm || 0,
        DonGia: room.GiaPhong,
        TongTienPhong: amounts.tongTienPhong,
        TienCoc: amounts.tienCoc,
        MaTT: walkIn ? BOOKING_STATUS.DA_XAC_NHAN : BOOKING_STATUS.CHO_XAC_NHAN,
        NguonDat: walkIn ? data.nguonDat || BOOKING_SOURCE.TAI_QUAY : BOOKING_SOURCE.WEBSITE,
        GhiChu: data.ghiChu || null,
        NguoiTao: user.maND,
        NguoiXacNhan: walkIn ? user.maND : null,
        NgayXacNhan: walkIn ? new Date() : null,
      },
      { transaction: t },
    );

    if (walkIn) {
      await paymentService().recordTransaction(
        {
          maDP: created.MaDP,
          loai: 'THU_COC',
          maPT: data.thuCoc.maPT,
          soTien: data.thuCoc.soTien,
          noiDung: `Cọc ${created.MaDP} tại quầy`,
          nguoiThu: user.maND,
        },
        t,
      );
    }
    return created;
  });

  await auditLogService.log(user.maND, 'THEM', 'DatPhong', booking.MaDP, null, booking.toJSON());
  return getBookingDetail(booking.MaDP, user);
}

// ---------- Xem đơn ----------

const TAB_STATUSES = {
  SAP_TOI: [BOOKING_STATUS.CHO_XAC_NHAN, BOOKING_STATUS.DA_XAC_NHAN, BOOKING_STATUS.DANG_O],
  HOAN_TAT: [BOOKING_STATUS.HOAN_TAT],
  DA_HUY: [BOOKING_STATUS.DA_HUY],
};

async function withDeposit(bookings) {
  const pay = paymentService();
  return Promise.all(
    bookings.map(async (b) => ({ ...b.toJSON(), tienCocDaThu: await pay.getPaidDeposit(b.MaDP) })),
  );
}

/** Đơn của khách đang đăng nhập (MH10), lọc theo tab. */
async function getMyBookings(user, { tab = 'SAP_TOI' } = {}) {
  const customer = await customerService.findByUser(user.maND);
  if (!customer) return [];
  const bookings = await DatPhong.findAll({
    where: { MaKH: customer.MaKH, MaTT: { [Op.in]: TAB_STATUSES[tab] || TAB_STATUSES.SAP_TOI } },
    include: detailInclude.filter((inc) => inc.as !== 'khachHang'),
    order: [['NgayNhan', tab === 'SAP_TOI' ? 'ASC' : 'DESC']],
  });
  return withDeposit(bookings);
}

/** Chi tiết một đơn kèm tiền cọc đã thu, các mốc thời gian và hạn hủy miễn phí. */
async function getBookingDetail(maDP, user) {
  const booking = await DatPhong.findByPk(maDP, { include: detailInclude });
  if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
  await assertOwner(booking, user);

  const pay = paymentService();
  const giaoDichs = await pay.listTransactions({ maDP }, user);
  const tienCocDaThu = await pay.getPaidDeposit(maDP);
  const firstDeposit = giaoDichs.find((g) => g.MaLoaiGD === 'THU_COC');

  // Mốc nhận/trả phòng và hóa đơn do module stay/invoice (Nhân) ghi
  const { HoSoLuuTru, HoaDon } = models;
  const hoSo = HoSoLuuTru ? await HoSoLuuTru.findOne({ where: { MaDP: maDP } }) : null;
  const hoaDon = HoaDon
    ? await HoaDon.findOne({ where: { MaDP: maDP, MaTT: { [Op.ne]: 'DA_HUY' } }, order: [['NgayLap', 'DESC']] })
    : null;

  const gioNhan = booking.phong?.homestay?.GioNhanPhong || '14:00';
  const { hanHuyMienPhi } = calcRefund({
    tienCocDaThu,
    ngayNhan: booking.NgayNhan,
    gioNhanPhong: gioNhan,
    soGioMienPhi: await freeCancelHours(),
  });

  // Hoàn tiền khi hủy: tách tiền cọc đã thu và tiền đã hoàn để khách thấy đúng sau khi kế toán chi
  const cocGoc = giaoDichs.filter((g) => !g.MaHD && g.MaLoaiGD === 'THU_COC').reduce((s, g) => s + g.SoTien, 0);
  const hoanRows = giaoDichs.filter((g) => !g.MaHD && g.MaLoaiGD === 'HOAN_TIEN');
  const tienDaHoan = hoanRows.reduce((s, g) => s + g.SoTien, 0);
  const yeuCauHoan = models.YeuCauPheDuyet
    ? await models.YeuCauPheDuyet.findOne({ where: { Loai: 'HOAN_TIEN', MaThamChieu: maDP }, order: [['NgayTao', 'DESC']] })
    : null;
  let trangThaiHoan = null;
  if (tienDaHoan > 0) trangThaiHoan = 'DA_HOAN';
  else if (yeuCauHoan?.TrangThai === 'DA_DUYET') trangThaiHoan = 'CHO_CHI';
  else if (yeuCauHoan?.TrangThai === 'TU_CHOI') trangThaiHoan = 'TU_CHOI';
  else if (yeuCauHoan) trangThaiHoan = 'CHO_DUYET';
  const daHuy = booking.MaTT === 'DA_HUY';
  // Đã gửi đánh giá (chưa bị xóa) thì trang khách ẩn nút "Viết đánh giá"
  const [dg] = await db.query("SELECT COUNT(*) AS n FROM DanhGia WHERE MaDP = ? AND TrangThai <> 'DA_XOA'", [maDP]);
  const daDanhGia = Number(dg?.n || 0) > 0;

  return {
    ...booking.toJSON(),
    tienCocDaThu,
    tienCocGoc: cocGoc,
    tienDaHoan,
    hoanTien: trangThaiHoan && {
      trangThai: trangThaiHoan,
      soTien: tienDaHoan || yeuCauHoan?.SoTien || booking.TienHoanDuKien,
      thoiGian: hoanRows.length ? hoanRows[hoanRows.length - 1].ThoiGian : null,
    },
    daDanhGia,
    // Đơn đã hủy không còn phải trả gì thêm
    conLaiKhiTraPhong: daHuy ? 0 : booking.TongTienPhong - tienCocDaThu,
    hanHuyMienPhi,
    coTheHuy: CANCELLABLE.includes(booking.MaTT),
    giaoDichs,
    maHoSo: hoSo?.MaHoSo || null,
    maHD: hoaDon?.MaHD || null,
    moc: {
      datLuc: booking.NgayTao,
      cocLuc: firstDeposit?.ThoiGian || null,
      xacNhanLuc: booking.NgayXacNhan,
      nhanPhongLuc: hoSo?.GioNhanThucTe || null,
      traPhongLuc: hoSo?.GioTraThucTe || null,
      huyLuc: booking.NgayHuy,
    },
  };
}

/** Danh sách đơn cho lễ tân/quản lý (MH13, MH37, tra cứu ở MH16), kèm số đếm theo trạng thái. */
async function listBookings({ trangThai, q, tuNgay, denNgay, maLoaiPhong, nguonDat, page = 1, pageSize = 10 } = {}) {
  const where = {};
  if (tuNgay) where.NgayNhan = { ...(where.NgayNhan || {}), [Op.gte]: tuNgay };
  if (denNgay) where.NgayNhan = { ...(where.NgayNhan || {}), [Op.lte]: denNgay };
  if (nguonDat) where.NguonDat = nguonDat;
  if (q) {
    const like = { [Op.like]: `%${q}%` };
    where[Op.or] = [{ MaDP: like }, { '$khachHang.HoTen$': like }, { '$khachHang.SoDienThoai$': like }];
  }
  const include = [
    { model: KhachHang, as: 'khachHang', attributes: ['MaKH', 'HoTen', 'SoDienThoai', 'CCCD'] },
    {
      model: Phong,
      as: 'phong',
      attributes: ['MaPhong', 'SoPhong', 'MaLoaiPhong', 'MaTT'],
      where: maLoaiPhong ? { MaLoaiPhong: maLoaiPhong } : undefined,
      include: [{ model: LoaiPhong, as: 'loaiPhong', attributes: ['TenLoaiPhong'] }],
    },
  ];

  // Số đếm trên tab tính theo cùng bộ lọc nhưng bỏ điều kiện trạng thái
  const grouped = await DatPhong.findAll({
    where,
    // Bỏ include lồng và mọi cột của bảng phụ để chạy được với ONLY_FULL_GROUP_BY của MySQL
    include: include.map(({ include: _nested, ...inc }) => ({ ...inc, attributes: [] })),
    attributes: ['MaTT', [models.sequelize.fn('COUNT', models.sequelize.col('DatPhong.MaDP')), 'soLuong']],
    group: ['DatPhong.MaTT'],
    raw: true,
  });
  const counts = { TAT_CA: 0 };
  grouped.forEach((g) => {
    counts[g.MaTT] = Number(g.soLuong);
    counts.TAT_CA += Number(g.soLuong);
  });

  if (trangThai) where.MaTT = trangThai;
  const limit = Math.min(Number(pageSize) || 10, 100);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;
  const { rows, count } = await DatPhong.findAndCountAll({
    where,
    include,
    order: [['NgayTao', trangThai === BOOKING_STATUS.CHO_XAC_NHAN ? 'ASC' : 'DESC']],
    limit,
    offset,
    distinct: true,
  });

  return {
    rows: await withDeposit(rows),
    counts,
    meta: { page: Number(page) || 1, pageSize: limit, total: count },
  };
}

// ---------- UC13 Xác nhận đặt phòng ----------

/** Kiểm tra trước khi xác nhận: phòng còn trống suốt thời gian lưu trú hay đã trùng đơn khác. */
async function checkAvailability(maDP) {
  const booking = await DatPhong.findByPk(maDP);
  if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
  const conflicts = await roomService.findConflicts(booking.MaPhong, booking.NgayNhan, booking.NgayTra, maDP);
  return { phongTrong: conflicts.length === 0, trungLich: conflicts };
}

async function confirmBooking(maDP, user) {
  const booking = await db.transaction(async (t) => {
    const b = await lockBooking(maDP, t);
    assertTransition(b.MaTT, BOOKING_STATUS.DA_XAC_NHAN);
    await Phong.findByPk(b.MaPhong, { transaction: t, lock: t.LOCK.UPDATE });
    const conflicts = await roomService.findConflicts(b.MaPhong, b.NgayNhan, b.NgayTra, maDP, t);
    if (conflicts.length) {
      const room = await Phong.findByPk(b.MaPhong, { transaction: t });
      throw new AppError(
        'BOOKING_CONFLICT',
        `Phòng ${room.SoPhong} đã có đơn ${conflicts.map((c) => c.MaDP).join(', ')} trùng lịch – không thể xác nhận`,
        409,
        { trungLich: conflicts.map((c) => c.toJSON()) },
      );
    }
    await b.update({ MaTT: BOOKING_STATUS.DA_XAC_NHAN, NguoiXacNhan: user.maND, NgayXacNhan: new Date() }, { transaction: t });
    return b;
  });
  await auditLogService.log(user.maND, 'DUYET', 'DatPhong', maDP, { MaTT: BOOKING_STATUS.CHO_XAC_NHAN }, { MaTT: booking.MaTT });
  return booking;
}

/** Từ chối đơn chờ xác nhận. Cọc đã nộp được đề xuất hoàn 100% (chủ homestay duyệt). */
async function rejectBooking(maDP, lyDo, user) {
  const booking = await db.transaction(async (t) => {
    const b = await lockBooking(maDP, t);
    if (b.MaTT !== BOOKING_STATUS.CHO_XAC_NHAN) {
      throw new AppError('BOOKING_INVALID_STATUS', 'Chỉ từ chối được đơn đang chờ xác nhận', 409);
    }
    const paid = await paymentService().getPaidDeposit(maDP, t);
    await b.update(
      { MaTT: BOOKING_STATUS.DA_HUY, LyDoTuChoi: lyDo, NgayHuy: new Date(), TienHoanDuKien: paid },
      { transaction: t },
    );
    if (paid > 0) {
      await approvalService().create(
        { loai: 'HOAN_TIEN', maThamChieu: maDP, soTien: paid, lyDo: `Từ chối đơn ${maDP}: ${lyDo}`, nguoiDeXuat: user.maND },
        t,
      );
    }
    return b;
  });
  await auditLogService.log(user.maND, 'SUA', 'DatPhong', maDP, { MaTT: BOOKING_STATUS.CHO_XAC_NHAN }, { MaTT: booking.MaTT, LyDoTuChoi: lyDo });
  return booking;
}

/**
 * Đổi phòng cho đơn chưa nhận phòng, giữ nguyên giá đã đặt.
 * Nhân gọi trong transaction nhận phòng (truyền t); lễ tân gọi qua PUT /bookings/:id/room.
 */
async function changeRoom(maDP, maPhongMoi, user, t = null) {
  const run = async (tx) => {
    const b = await lockBooking(maDP, tx);
    if (!CANCELLABLE.includes(b.MaTT)) {
      throw new AppError('BOOKING_INVALID_STATUS', 'Chỉ đổi phòng cho đơn chưa nhận phòng', 409);
    }
    if (b.MaPhong === Number(maPhongMoi)) return b;
    const room = await Phong.findByPk(maPhongMoi, { transaction: tx, lock: tx.LOCK.UPDATE });
    if (!room) throw new AppError('ROOM_NOT_FOUND', 'Không tìm thấy phòng', 404);
    if (room.MaTT === ROOM_STATUS.BAO_TRI) throw new AppError('ROOM_MAINTENANCE', `Phòng ${room.SoPhong} đang bảo trì`, 409);
    assertGuests({ soNguoiLon: b.SoNguoiLon, soTreEm: b.SoTreEm, sucChua: room.SucChua });
    const free = await roomService.isRoomAvailable(room.MaPhong, b.NgayNhan, b.NgayTra, maDP, tx);
    if (!free) throw new AppError('ROOM_NOT_AVAILABLE', `Phòng ${room.SoPhong} không trống trong thời gian lưu trú`, 409);
    const before = b.MaPhong;
    await b.update({ MaPhong: room.MaPhong }, { transaction: tx });
    await auditLogService.log(user.maND, 'SUA', 'DatPhong', maDP, { MaPhong: before }, { MaPhong: room.MaPhong });
    return b;
  };
  return t ? run(t) : db.transaction(run);
}

async function updateInternalNote(maDP, ghiChuNoiBo, user) {
  const booking = await DatPhong.findByPk(maDP);
  if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
  await booking.update({ GhiChuNoiBo: ghiChuNoiBo });
  await auditLogService.log(user.maND, 'SUA', 'DatPhong', maDP, null, { GhiChuNoiBo: ghiChuNoiBo });
  return booking;
}

/** Đổi trạng thái đơn theo BOOKING_TRANSITIONS. Nhân gọi khi nhận phòng (DANG_O) và trả phòng (HOAN_TAT). */
async function changeStatus(maDP, trangThaiMoi, t) {
  const run = async (tx) => {
    const b = await lockBooking(maDP, tx);
    if (b.MaTT === trangThaiMoi) return b;
    assertTransition(b.MaTT, trangThaiMoi);
    await b.update({ MaTT: trangThaiMoi }, { transaction: tx });
    return b;
  };
  return t ? run(t) : db.transaction(run);
}

// ---------- UC10 Hủy đặt phòng ----------

async function listCancelReasons() {
  return LyDoHuy.findAll({ order: [['MaLyDo', 'ASC']] });
}

async function buildCancelPreview(booking, t = null) {
  if (!CANCELLABLE.includes(booking.MaTT)) {
    throw new AppError('BOOKING_NOT_CANCELLABLE', 'Đơn đã nhận phòng, hoàn tất hoặc đã hủy, không thể hủy', 409);
  }
  const room = await Phong.findByPk(booking.MaPhong, {
    include: [{ model: Homestay, as: 'homestay', attributes: ['GioNhanPhong'] }],
    transaction: t,
  });
  const tienCocDaThu = await paymentService().getPaidDeposit(booking.MaDP, t);
  const soGioMienPhi = await freeCancelHours();
  const refund = calcRefund({
    tienCocDaThu,
    ngayNhan: booking.NgayNhan,
    gioNhanPhong: room?.homestay?.GioNhanPhong || '14:00',
    soGioMienPhi,
  });
  return {
    maDP: booking.MaDP,
    tienCocDaThu,
    ...refund,
    chinhSach: `Hủy trước ${soGioMienPhi} giờ so với giờ nhận phòng: hoàn 100% tiền cọc. Hủy trễ hơn: không hoàn cọc.`,
    canPheDuyet: refund.tienHoan > 0,
  };
}

async function getCancelPreview(maDP, user) {
  const booking = await DatPhong.findByPk(maDP);
  if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
  await assertOwner(booking, user);
  return buildCancelPreview(booking);
}

/** Hủy đơn. Nếu được hoàn tiền thì tạo yêu cầu HOAN_TIEN để chủ homestay phê duyệt (Nam). */
async function cancelBooking(maDP, { maLyDo, ghiChu }, user) {
  let preview;
  const booking = await db.transaction(async (t) => {
    const b = await lockBooking(maDP, t);
    await assertOwner(b, user, t);
    const reason = await LyDoHuy.findByPk(maLyDo, { transaction: t });
    if (!reason) throw new AppError('CANCEL_REASON_REQUIRED', 'Vui lòng chọn lý do hủy', 400);
    preview = await buildCancelPreview(b, t);

    await b.update(
      {
        MaTT: BOOKING_STATUS.DA_HUY,
        MaLyDoHuy: maLyDo,
        GhiChuHuy: ghiChu || null,
        NgayHuy: new Date(),
        TienHoanDuKien: preview.tienHoan,
      },
      { transaction: t },
    );
    if (preview.tienHoan > 0) {
      await approvalService().create(
        {
          loai: 'HOAN_TIEN',
          maThamChieu: maDP,
          soTien: preview.tienHoan,
          lyDo: `Khách hủy đơn ${maDP}: ${reason.TenLyDo}`,
          nguoiDeXuat: user.maND,
        },
        t,
      );
    }
    return b;
  });
  await auditLogService.log(user.maND, 'SUA', 'DatPhong', maDP, null, { MaTT: booking.MaTT, TienHoanDuKien: preview.tienHoan });
  return { ...booking.toJSON(), tienHoan: preview.tienHoan, canPheDuyet: preview.canPheDuyet };
}

module.exports = {
  // hàm thuần
  calcBookingAmounts,
  assertGuests,
  assertTransition,
  calcRefund,
  // UC08
  createBooking,
  getMyBookings,
  getBookingDetail,
  listBookings,
  // UC13
  checkAvailability,
  confirmBooking,
  rejectBooking,
  changeRoom,
  updateInternalNote,
  changeStatus,
  // UC10
  listCancelReasons,
  getCancelPreview,
  cancelBooking,
};
