// Người phụ trách: Lữ Chiến Tấn Sang
// UC03 Hồ sơ cá nhân (MH03), UC04 Quản lý tài khoản (MH04).

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../config/db');
const NguoiDung = require('../models/NguoiDung');
const VaiTro = require('../models/VaiTro');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { CN, ROLE } = require('../constants/permissions');
const { generateCode, PREFIX } = require('../utils/codeGenerator');
const authService = require('./auth.service');
const auditLogService = require('./auditLog.service');

const { AUDIT_ACTION } = auditLogService;

async function getUserOrThrow(maND) {
  const user = await NguoiDung.findById(maND);
  if (!user) throw new AppError(ERR.USER_NOT_FOUND);
  return user;
}

/** Ném lỗi theo từng ô khi email / SĐT đã có người dùng. */
async function assertUnique({ email, soDienThoai }, exceptMaND = null) {
  const details = [];
  if (email && (await NguoiDung.existsBy('email', email, exceptMaND))) {
    details.push({ field: 'email', message: 'Email này đã được đăng ký' });
  }
  if (soDienThoai && (await NguoiDung.existsBy('soDienThoai', soDienThoai, exceptMaND))) {
    details.push({ field: 'soDienThoai', message: 'Số điện thoại này đã được đăng ký' });
  }
  if (details.length) {
    const code = details[0].field === 'email' ? ERR.AUTH_EMAIL_EXISTS : ERR.AUTH_PHONE_EXISTS;
    throw new AppError(code, { details });
  }
}

/**
 * Quản trị viên không đụng được tài khoản của quản trị viên khác (sửa, khóa, mở khóa):
 * lỡ một tài khoản quản trị bị lộ thì kẻ gian cũng không khóa hay chiếm được các tài khoản quản trị còn lại.
 */
function assertNotOtherAdmin(actor, target) {
  if (target.maVT === ROLE.QUAN_TRI && target.maND !== actor.maND) {
    throw new AppError(ERR.USER_ADMIN_PROTECTED);
  }
}

/** Không tạo mới hay nâng tài khoản lên quản trị viên qua hệ thống: kẻ gian chiếm được một tài khoản quản trị cũng không tự cấp thêm được. */
function assertNotGrantAdmin(maVT) {
  if (maVT === ROLE.QUAN_TRI) throw new AppError(ERR.USER_ADMIN_ROLE_LOCKED);
}

function pick(obj, keys) {
  return keys.reduce((acc, k) => (obj[k] !== undefined ? { ...acc, [k]: obj[k] } : acc), {});
}

// ---------------------------------------------------------------------------
// UC03 – Hồ sơ cá nhân
// ---------------------------------------------------------------------------

async function getMe(maND) {
  const user = await getUserOrThrow(maND);
  return authService.buildSession(user);
}

async function updateMe(actor, { hoTen, soDienThoai }) {
  const before = await getUserOrThrow(actor.maND);
  await assertUnique({ soDienThoai }, actor.maND);

  await NguoiDung.update(actor.maND, { hoTen, soDienThoai });
  await auditLogService.log(actor.maND, AUDIT_ACTION.SUA, 'NguoiDung', actor.maND,
    pick(before, ['hoTen', 'soDienThoai']), { hoTen, soDienThoai }, { ip: actor.ip });

  return getMe(actor.maND);
}

async function changePassword(actor, { matKhauHienTai, matKhauMoi }) {
  const user = await NguoiDung.findAuthById(actor.maND);
  if (!user) throw new AppError(ERR.USER_NOT_FOUND);

  const ok = await bcrypt.compare(matKhauHienTai, user.matKhau);
  if (!ok) {
    throw new AppError(ERR.AUTH_WRONG_CURRENT_PASSWORD, {
      details: [{ field: 'matKhauHienTai', message: 'Mật khẩu hiện tại không đúng' }],
    });
  }
  await authService.assertPasswordLength(matKhauMoi, 'matKhauMoi');

  await NguoiDung.update(actor.maND, { matKhau: await authService.hashPassword(matKhauMoi) });
  await auditLogService.log(actor.maND, AUDIT_ACTION.DOI_MAT_KHAU, 'NguoiDung', actor.maND, null,
    { cachThuc: 'Đổi tại hồ sơ' }, { ip: actor.ip });
  return { ok: true };
}

// ---------------------------------------------------------------------------
// UC04 – Quản lý tài khoản (Quản trị viên)
// ---------------------------------------------------------------------------

async function list(filters) {
  return NguoiDung.list(filters);
}

/** Chi tiết tài khoản cho Quản trị viên (không có mật khẩu). */
async function detail(maND) {
  return getUserOrThrow(maND);
}

function randomPassword() {
  // 10 ký tự, có chữ hoa, chữ thường, số
  const base = crypto.randomBytes(6).toString('base64').replace(/[^a-zA-Z0-9]/g, '').slice(0, 7);
  return `Gn${base}${crypto.randomInt(10, 99)}`;
}

/**
 * Tạo tài khoản. Không nhập mật khẩu thì hệ thống sinh mật khẩu tạm và trả về một lần
 * trong `matKhauTam` để Quản trị viên báo cho người dùng.
 */
async function create(actor, { hoTen, email, soDienThoai, maVT, matKhau }) {
  assertNotGrantAdmin(maVT);
  if (!(await VaiTro.findById(maVT))) throw new AppError(ERR.ROLE_NOT_FOUND);
  await assertUnique({ email, soDienThoai });

  const plain = matKhau || randomPassword();
  await authService.assertPasswordLength(plain);
  const hash = await authService.hashPassword(plain);

  const user = await db.transaction(async (t) => {
    const maND = await generateCode(PREFIX.NGUOI_DUNG, t);
    const created = await NguoiDung.create({ maND, hoTen, email, soDienThoai, matKhau: hash, maVT }, t);
    await auditLogService.log(actor.maND, AUDIT_ACTION.THEM, 'NguoiDung', maND, null,
      { hoTen, email, soDienThoai, maVT }, { t, ip: actor.ip, maCN: CN.TAI_KHOAN });
    return created;
  });

  const result = { ...user };
  if (!matKhau) result.matKhauTam = plain;
  return result;
}

async function update(actor, maND, { hoTen, email, soDienThoai, maVT }) {
  const before = await getUserOrThrow(maND);
  assertNotOtherAdmin(actor, before);
  if (maVT && maVT !== before.maVT) {
    if (maND === actor.maND) throw new AppError(ERR.USER_CANNOT_CHANGE_OWN_ROLE);
    assertNotGrantAdmin(maVT);
    if (!(await VaiTro.findById(maVT))) throw new AppError(ERR.ROLE_NOT_FOUND);
  }
  await assertUnique({ email, soDienThoai }, maND);

  const changes = pick({ hoTen, email, soDienThoai, maVT }, ['hoTen', 'email', 'soDienThoai', 'maVT']);
  await NguoiDung.update(maND, changes);
  await auditLogService.log(actor.maND, AUDIT_ACTION.SUA, 'NguoiDung', maND,
    pick(before, Object.keys(changes)), changes, { ip: actor.ip, maCN: CN.TAI_KHOAN });

  return detail(maND);
}

async function lock(actor, maND, { lyDo }) {
  if (maND === actor.maND) throw new AppError(ERR.USER_CANNOT_LOCK_SELF);
  const before = await getUserOrThrow(maND);
  assertNotOtherAdmin(actor, before);

  await NguoiDung.update(maND, { trangThai: 'DA_KHOA', lyDoKhoa: lyDo || null });
  await auditLogService.log(actor.maND, AUDIT_ACTION.KHOA, 'NguoiDung', maND,
    { trangThai: before.trangThai }, { trangThai: 'DA_KHOA', lyDoKhoa: lyDo || null },
    { ip: actor.ip, maCN: CN.TAI_KHOAN });
  return detail(maND);
}

async function unlock(actor, maND) {
  const before = await getUserOrThrow(maND);
  assertNotOtherAdmin(actor, before);

  await NguoiDung.update(maND, { trangThai: 'HOAT_DONG', lyDoKhoa: null, soLanSai: 0, khoaDen: null });
  await auditLogService.log(actor.maND, AUDIT_ACTION.MO_KHOA, 'NguoiDung', maND,
    { trangThai: before.trangThai }, { trangThai: 'HOAT_DONG' }, { ip: actor.ip, maCN: CN.TAI_KHOAN });
  return detail(maND);
}

module.exports = { getMe, updateMe, changePassword, list, detail, create, update, lock, unlock };
