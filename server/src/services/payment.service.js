// UC09 – Thanh toán. Mọi khoản tiền vào/ra đều ghi thành GiaoDichThanhToan.
// Hàm cung cấp cho người khác: recordTransaction() (Tài: thu cọc tại quầy; Nam: hoàn tiền), getPaidDeposit().
const { Op } = require('sequelize');
const db = require('../config/db');
const { GiaoDichThanhToan, DatPhong, KhachHang } = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const { toMoney, sum } = require('../utils/money');
const { today } = require('../utils/date');
const { TRANSACTION_TYPE, PAYMENT_METHOD, BOOKING_STATUS } = require('../constants/status');

const CUSTOMER_ROLE = 'KHACH_HANG';

/** Mã giao dịch theo ngày: TXN-20261010-001, TXN-20261010-002… */
async function nextTransactionCode(t) {
  const prefix = `TXN-${today().replace(/-/g, '')}-`;
  const last = await GiaoDichThanhToan.findOne({
    where: { MaGD: { [Op.like]: `${prefix}%` } },
    order: [['MaGD', 'DESC']],
    transaction: t,
    lock: t ? t.LOCK.UPDATE : undefined,
  });
  const next = last ? Number(last.MaGD.slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(next).padStart(3, '0')}`;
}

/**
 * Ghi một giao dịch. soTien luôn dương, chiều tiền theo loai (THU_COC, THANH_TOAN vào; HOAN_TIEN ra).
 * Phải gọi trong transaction của bên gọi để giao dịch và nghiệp vụ cùng thành công hoặc cùng hủy.
 */
async function recordTransaction({ maHD = null, maDP = null, loai, maPT, soTien, noiDung, nguoiThu }, t) {
  if (!Object.values(TRANSACTION_TYPE).includes(loai)) {
    throw new AppError('PAYMENT_INVALID_TYPE', 'Loại giao dịch không hợp lệ', 400);
  }
  if (!Object.values(PAYMENT_METHOD).includes(maPT)) {
    throw new AppError('PAYMENT_INVALID_METHOD', 'Phương thức thanh toán không hợp lệ', 400);
  }
  const amount = toMoney(soTien);
  if (amount <= 0) throw new AppError('PAYMENT_INVALID_AMOUNT', 'Số tiền phải lớn hơn 0', 400);
  if (!maHD && !maDP) throw new AppError('PAYMENT_NO_REFERENCE', 'Giao dịch phải gắn với đơn hoặc hóa đơn', 400);

  return GiaoDichThanhToan.create(
    {
      MaGD: await nextTransactionCode(t),
      MaHD: maHD,
      MaDP: maDP,
      MaLoaiGD: loai,
      MaPT: maPT,
      SoTien: amount,
      ThoiGian: new Date(),
      NoiDung: noiDung,
      NguoiThu: nguoiThu,
    },
    { transaction: t },
  );
}

/** Tiền cọc thực còn giữ của đơn = tổng thu cọc − khoản đã hoàn lại theo đơn (không gắn hóa đơn). */
async function getPaidDeposit(maDP, t = null) {
  const rows = await GiaoDichThanhToan.findAll({
    where: { MaDP: maDP, MaHD: null, MaLoaiGD: { [Op.in]: [TRANSACTION_TYPE.THU_COC, TRANSACTION_TYPE.HOAN_TIEN] } },
    attributes: ['MaLoaiGD', 'SoTien'],
    transaction: t,
  });
  return sum(rows, (r) => (r.MaLoaiGD === TRANSACTION_TYPE.HOAN_TIEN ? -r.SoTien : r.SoTien));
}

/** Số đã thu cho một hóa đơn (thanh toán − hoàn lại khách). */
async function getPaidForInvoice(maHD, t = null) {
  const rows = await GiaoDichThanhToan.findAll({
    where: { MaHD: maHD, MaLoaiGD: { [Op.in]: [TRANSACTION_TYPE.THANH_TOAN, TRANSACTION_TYPE.HOAN_TIEN] } },
    attributes: ['MaLoaiGD', 'SoTien'],
    transaction: t,
  });
  return sum(rows, (r) => (r.MaLoaiGD === TRANSACTION_TYPE.HOAN_TIEN ? -r.SoTien : r.SoTien));
}

async function assertCustomerOwns(booking, user, t) {
  if (user.vaiTro !== CUSTOMER_ROLE) return;
  const customer = await KhachHang.findOne({ where: { MaND: user.maND }, transaction: t });
  if (!customer || customer.MaKH !== booking.MaKH) {
    throw new AppError('FORBIDDEN', 'Bạn không có quyền với đơn này', 403);
  }
}

/** Số cọc còn phải nộp và trần được nộp (không vượt tổng tiền phòng). */
function depositDue(booking, paid) {
  return {
    conPhaiCoc: Math.max(0, booking.TienCoc - paid),
    toiDaDuocNop: Math.max(0, booking.TongTienPhong - paid),
  };
}

/** UC09 – nộp tiền cọc cho đơn (khách trên web hoặc lễ tân thu hộ). Có thể tách nhiều phương thức. */
async function payDeposit({ maDP, payments }, user) {
  return db.transaction(async (t) => {
    const booking = await DatPhong.findByPk(maDP, { transaction: t, lock: t.LOCK.UPDATE });
    if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
    await assertCustomerOwns(booking, user, t);
    if (![BOOKING_STATUS.CHO_XAC_NHAN, BOOKING_STATUS.DA_XAC_NHAN].includes(booking.MaTT)) {
      throw new AppError('BOOKING_INVALID_STATUS', 'Đơn này không còn nhận tiền cọc', 409);
    }

    const paid = await getPaidDeposit(maDP, t);
    const { conPhaiCoc, toiDaDuocNop } = depositDue(booking, paid);
    const total = sum(payments, (p) => p.soTien);
    if (total > toiDaDuocNop) {
      throw new AppError('PAYMENT_OVER_TOTAL', `Số tiền vượt tổng tiền phòng còn lại (${toiDaDuocNop} đ)`, 422);
    }
    if (total < conPhaiCoc) {
      throw new AppError('PAYMENT_DEPOSIT_TOO_LOW', `Cần nộp tối thiểu ${conPhaiCoc} đ tiền cọc`, 422);
    }

    const giaoDichs = [];
    for (const p of payments) {
      giaoDichs.push(
        await recordTransaction(
          { maDP, loai: TRANSACTION_TYPE.THU_COC, maPT: p.maPT, soTien: p.soTien, noiDung: `Cọc ${maDP}`, nguoiThu: user.maND },
          t,
        ),
      );
    }
    await auditLogService.log(user.maND, 'THEM', 'GiaoDichThanhToan', giaoDichs.map((g) => g.MaGD).join(','), null, { maDP, total });
    return { giaoDichs, tienCocDaThu: paid + total };
  });
}

/** Thông tin cần cho màn hình nộp cọc (MH09). */
async function getDepositInfo(maDP, user) {
  const booking = await DatPhong.findByPk(maDP);
  if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
  await assertCustomerOwns(booking, user);
  const paid = await getPaidDeposit(maDP);
  return {
    maDP,
    trangThai: booking.MaTT,
    soDem: booking.SoDem,
    donGia: booking.DonGia,
    tongTienPhong: booking.TongTienPhong,
    tienCocYeuCau: booking.TienCoc,
    tienCocDaThu: paid,
    ...depositDue(booking, paid),
  };
}

async function listTransactions({ maDP, maHD }, user) {
  if (!maDP && !maHD) throw new AppError('PAYMENT_NO_REFERENCE', 'Cần mã đơn hoặc mã hóa đơn', 400);
  if (maDP) {
    const booking = await DatPhong.findByPk(maDP);
    if (!booking) throw new AppError('BOOKING_NOT_FOUND', 'Không tìm thấy đơn đặt phòng', 404);
    await assertCustomerOwns(booking, user);
  }
  const where = {};
  if (maDP) where.MaDP = maDP;
  if (maHD) where.MaHD = maHD;
  return GiaoDichThanhToan.findAll({ where, order: [['ThoiGian', 'ASC']] });
}

module.exports = {
  nextTransactionCode,
  recordTransaction,
  getPaidDeposit,
  getPaidForInvoice,
  payDeposit,
  getDepositInfo,
  listTransactions,
  assertCustomerOwns,
};
