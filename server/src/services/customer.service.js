// Khách hàng (MH39) và tìm/tạo hồ sơ khách khi đặt phòng (UC08).
const { Op } = require('sequelize');
const db = require('../config/db');
const models = require('../models');
const AppError = require('../utils/AppError');
const auditLogService = require('./auditLog.service');
const codeGenerator = require('../utils/codeGenerator');
const { BOOKING_STATUS } = require('../constants/status');
const { addDays } = require('../utils/date');

const { KhachHang, DatPhong, Phong } = models;
const STAYED = [BOOKING_STATUS.DANG_O, BOOKING_STATUS.HOAN_TAT];
const REGULAR_THRESHOLD = 2; // từ 2 lần lưu trú trở lên là "Khách quen"

async function createCustomer(data, t) {
  const maKH = await codeGenerator.generate(KhachHang, 'MaKH', 'KH', t);
  return KhachHang.create(
    {
      MaKH: maKH,
      MaND: data.maND || null,
      HoTen: data.hoTen,
      SoDienThoai: data.soDienThoai,
      Email: data.email || null,
      CCCD: data.cccd || null,
      QuocTich: data.quocTich || 'Việt Nam',
      GhiChu: data.ghiChu || null,
    },
    { transaction: t },
  );
}

// Bổ sung các thông tin còn trống, không ghi đè dữ liệu cũ
async function fillMissing(customer, data, t) {
  const patch = {};
  if (!customer.CCCD && data.cccd) patch.CCCD = data.cccd;
  if (!customer.Email && data.email) patch.Email = data.email;
  if (Object.keys(patch).length) await customer.update(patch, { transaction: t });
  return customer;
}

/** Khách đặt trên web: hồ sơ khách gắn với tài khoản đăng nhập, chưa có thì tạo. */
async function findOrCreateForUser(user, data, t) {
  const existing = await KhachHang.findOne({ where: { MaND: user.maND }, transaction: t });
  if (existing) return fillMissing(existing, data, t);
  return createCustomer({ ...data, maND: user.maND }, t);
}

/** Đặt tại quầy: dùng maKH nếu chọn khách cũ, nếu không thì tìm theo SĐT, cuối cùng tạo mới. */
async function findOrCreateWalkIn({ maKH, khach }, t) {
  if (maKH) {
    const customer = await KhachHang.findByPk(maKH, { transaction: t });
    if (!customer) throw new AppError('CUSTOMER_NOT_FOUND', 'Không tìm thấy khách hàng', 404);
    return fillMissing(customer, khach || {}, t);
  }
  const byPhone = await KhachHang.findOne({ where: { SoDienThoai: khach.soDienThoai }, transaction: t });
  if (byPhone) return fillMissing(byPhone, khach, t);
  return createCustomer(khach, t);
}

async function findByUser(maND, t = null) {
  return KhachHang.findOne({ where: { MaND: maND }, transaction: t });
}

/** Tổng chi tiêu theo hóa đơn đã thanh toán (tạm tính − giảm giá), gom theo khách. */
async function spendingByCustomer(maKHs) {
  const { HoaDon } = models;
  if (!HoaDon || !maKHs.length) return {};
  const invoices = await HoaDon.findAll({
    where: { MaTT: 'DA_THANH_TOAN' },
    attributes: ['TamTinh', 'GiamGia'],
    include: [{ model: DatPhong, as: 'datPhong', attributes: ['MaKH'], where: { MaKH: { [Op.in]: maKHs } } }],
  });
  return invoices.reduce((acc, inv) => {
    const key = inv.datPhong.MaKH;
    acc[key] = (acc[key] || 0) + inv.TamTinh - inv.GiamGia;
    return acc;
  }, {});
}

/**
 * Gắn số đêm và ngày ra thực tế (theo hồ sơ lưu trú) vào từng đơn.
 * Khách trả sớm thì SoDemTinhTien nhỏ hơn SoDem của đơn: tổng đêm và ngày ra phải theo số thực tế.
 */
async function withActualStay(bookings) {
  const plain = bookings.map((b) => (b.toJSON ? b.toJSON() : b));
  const ids = plain.map((b) => b.MaDP);
  const stays = ids.length && models.HoSoLuuTru
    ? await models.HoSoLuuTru.findAll({ where: { MaDP: { [Op.in]: ids } }, attributes: ['MaDP', 'SoDemTinhTien'] })
    : [];
  return plain.map((b) => {
    const soDem = stays.find((s) => s.MaDP === b.MaDP)?.SoDemTinhTien || b.SoDem;
    return { ...b, SoDemThucTe: soDem, NgayTraThucTe: b.NgayNhan && soDem ? addDays(b.NgayNhan, soDem) : b.NgayTra };
  });
}

function summarize(customer, bookings, spending) {
  const stayed = bookings.filter((b) => STAYED.includes(b.MaTT));
  const lastStay = stayed.map((b) => b.NgayTraThucTe || b.NgayTra).sort().pop() || null;
  return {
    ...customer.toJSON(),
    soLanLuuTru: stayed.length,
    soDem: stayed.reduce((s, b) => s + (b.SoDemThucTe || b.SoDem), 0),
    tongChiTieu: spending[customer.MaKH] || 0,
    lanGanNhat: lastStay,
    nhan: stayed.length >= REGULAR_THRESHOLD ? 'KHACH_QUEN' : 'KHACH_MOI',
  };
}

async function searchCustomers({ q, page = 1, pageSize = 10 } = {}) {
  const where = {};
  if (q) {
    const like = { [Op.like]: `%${q}%` };
    where[Op.or] = [{ MaKH: like }, { HoTen: like }, { SoDienThoai: like }, { Email: like }];
  }
  const limit = Math.min(Number(pageSize) || 10, 100);
  const offset = (Math.max(Number(page) || 1, 1) - 1) * limit;
  const { rows, count } = await KhachHang.findAndCountAll({ where, order: [['MaKH', 'DESC']], limit, offset });

  const maKHs = rows.map((c) => c.MaKH);
  const bookings = maKHs.length
    ? await withActualStay(await DatPhong.findAll({ where: { MaKH: { [Op.in]: maKHs } }, attributes: ['MaDP', 'MaKH', 'MaTT', 'NgayNhan', 'NgayTra', 'SoDem'] }))
    : [];
  const spending = await spendingByCustomer(maKHs);

  return {
    rows: rows.map((c) => summarize(c, bookings.filter((b) => b.MaKH === c.MaKH), spending)),
    meta: { page: Number(page) || 1, pageSize: limit, total: count },
  };
}

async function getCustomerDetail(maKH) {
  const customer = await KhachHang.findByPk(maKH);
  if (!customer) throw new AppError('CUSTOMER_NOT_FOUND', 'Không tìm thấy khách hàng', 404);

  const bookings = await withActualStay(await DatPhong.findAll({
    where: { MaKH: maKH },
    include: [{ model: Phong, as: 'phong', attributes: ['SoPhong'] }],
    order: [['NgayNhan', 'DESC']],
  }));
  const spending = await spendingByCustomer([maKH]);

  // Đánh giá thuộc module review (Trọng); chỉ đọc nếu model đã có
  let danhGias = [];
  if (models.DanhGia && bookings.length) {
    danhGias = await models.DanhGia.findAll({ where: { MaDP: { [Op.in]: bookings.map((b) => b.MaDP) } } });
  } else if (bookings.length) {
    // Bảng DanhGia của Trọng đọc bằng SQL; trả về PascalCase như các bảng khác của màn MH39
    const rows = await db.query(
      "SELECT MaDG, MaDP, SoSao, YKien, NgayGui FROM DanhGia WHERE MaDP IN (?) AND TrangThai <> 'DA_XOA' ORDER BY NgayGui DESC",
      [bookings.map((b) => b.MaDP)],
    );
    danhGias = rows.map((r) => ({ MaDG: r.maDG, MaDP: r.maDP, SoSao: r.soSao, YKien: r.yKien, NgayGui: r.ngayGui }));
  }

  return { ...summarize(customer, bookings, spending), datPhongs: bookings, danhGias };
}

async function updateCustomer(maKH, data, user) {
  const customer = await KhachHang.findByPk(maKH);
  if (!customer) throw new AppError('CUSTOMER_NOT_FOUND', 'Không tìm thấy khách hàng', 404);
  if (data.soDienThoai && data.soDienThoai !== customer.SoDienThoai) {
    const dup = await KhachHang.count({ where: { SoDienThoai: data.soDienThoai, MaKH: { [Op.ne]: maKH } } });
    if (dup) throw new AppError('CUSTOMER_PHONE_EXISTS', 'Số điện thoại đã thuộc khách hàng khác', 409);
  }
  const map = { hoTen: 'HoTen', soDienThoai: 'SoDienThoai', email: 'Email', cccd: 'CCCD', quocTich: 'QuocTich', ghiChu: 'GhiChu' };
  const row = {};
  Object.entries(map).forEach(([k, c]) => {
    if (data[k] !== undefined) row[c] = data[k];
  });
  const before = customer.toJSON();
  await customer.update(row);
  await auditLogService.log(user.maND, 'SUA', 'KhachHang', maKH, before, customer.toJSON());
  return customer;
}

module.exports = {
  findOrCreateForUser,
  findOrCreateWalkIn,
  findByUser,
  searchCustomers,
  getCustomerDetail,
  updateCustomer,
};
