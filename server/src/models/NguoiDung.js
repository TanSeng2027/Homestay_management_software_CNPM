// Người phụ trách: Lữ Chiến Tấn Sang
// Model bảng NguoiDung.
// Hàm find* thường KHÔNG trả mật khẩu và mã đặt lại; chỉ hàm findAuth* (dùng cho đăng nhập) mới trả.

const db = require('../config/db');

const PUBLIC_COLUMNS = `
  n.MaND, n.HoTen, n.Email, n.SoDienThoai, n.MaVT, v.TenVT, v.LaNhanVien,
  n.TrangThai, n.LyDoKhoa, n.LanDangNhapCuoi, n.NgayTao, n.NgayCapNhat`;

const AUTH_COLUMNS = `
  ${PUBLIC_COLUMNS}, n.MatKhau, n.SoLanSai, n.KhoaDen,
  n.MaDatLai, n.HanMaDatLai, n.LanGuiMaCuoi, n.SoLanNhapMaSai`;

const FROM = 'FROM NguoiDung n JOIN VaiTro v ON v.MaVT = n.MaVT';

const UPDATABLE = [
  'hoTen',
  'email',
  'soDienThoai',
  'matKhau',
  'maVT',
  'trangThai',
  'lyDoKhoa',
  'soLanSai',
  'khoaDen',
  'maDatLai',
  'hanMaDatLai',
  'lanGuiMaCuoi',
  'soLanNhapMaSai',
  'lanDangNhapCuoi',
];

async function findById(maND, t = null) {
  return db.queryOne(`SELECT ${PUBLIC_COLUMNS} ${FROM} WHERE n.MaND = ?`, [maND], t);
}

async function findAuthById(maND, t = null) {
  return db.queryOne(`SELECT ${AUTH_COLUMNS} ${FROM} WHERE n.MaND = ?`, [maND], t);
}

async function findAuthByEmail(email, t = null) {
  return db.queryOne(`SELECT ${AUTH_COLUMNS} ${FROM} WHERE n.Email = ?`, [email], t);
}

/**
 * Tài khoản Lễ tân / Nhân viên gắn với hồ sơ nhân viên đã nghỉ việc (MH14 DangLamViec = 0) thì không được dùng.
 * Quản trị viên và khách không xét. Truy vấn riêng để không đổi câu FROM chung (NhanVien cũng có HoTen, Email…).
 */
async function isInactiveStaff(user, t = null) {
  if (!user || !['LT', 'NV'].includes(user.maVT)) return false;
  const row = await db.queryOne('SELECT DangLamViec FROM NhanVien WHERE MaND = ? LIMIT 1', [user.maND], t);
  return Boolean(row) && !Number(row.dangLamViec);
}

/** Kiểm tra trùng email / số điện thoại, bỏ qua chính tài khoản `exceptMaND` khi sửa. */
async function existsBy(column, value, exceptMaND = null, t = null) {
  const allowed = { email: 'Email', soDienThoai: 'SoDienThoai' };
  const col = allowed[column];
  if (!col || !value) return false;
  const row = await db.queryOne(
    `SELECT MaND FROM NguoiDung WHERE ${col} = ? ${exceptMaND ? 'AND MaND <> ?' : ''} LIMIT 1`,
    exceptMaND ? [value, exceptMaND] : [value],
    t,
  );
  return Boolean(row);
}

async function create({ maND, hoTen, email, soDienThoai, matKhau, maVT }, t = null) {
  await db.query(
    `INSERT INTO NguoiDung (MaND, HoTen, Email, SoDienThoai, MatKhau, MaVT)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [maND, hoTen, email, soDienThoai || null, matKhau, maVT],
    t,
  );
  return findById(maND, t);
}

async function update(maND, fields, t = null) {
  const { clause, values, isEmpty } = db.buildSet(fields, UPDATABLE);
  if (isEmpty) return 0;
  const result = await db.query(`UPDATE NguoiDung SET ${clause} WHERE MaND = ?`, [...values, maND], t);
  return result.affectedRows;
}

/** Danh sách tài khoản có lọc, dùng cho MH04. */
async function list({ q, maVT, trangThai, limit = 10, offset = 0 } = {}, t = null) {
  const where = [];
  const params = [];
  if (q) {
    where.push('(n.HoTen LIKE ? OR n.Email LIKE ? OR n.SoDienThoai LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (maVT) {
    where.push('n.MaVT = ?');
    params.push(maVT);
  }
  if (trangThai) {
    where.push('n.TrangThai = ?');
    params.push(trangThai);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const rows = await db.query(
    `SELECT ${PUBLIC_COLUMNS} ${FROM} ${whereSql} ORDER BY n.NgayTao DESC, n.MaND DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
    t,
  );
  const countRow = await db.queryOne(`SELECT COUNT(*) AS Total ${FROM} ${whereSql}`, params, t);
  return { rows, total: countRow ? countRow.total : 0 };
}

module.exports = {
  isInactiveStaff,
  findById,
  findAuthById,
  findAuthByEmail,
  existsBy,
  create,
  update,
  list,
};
