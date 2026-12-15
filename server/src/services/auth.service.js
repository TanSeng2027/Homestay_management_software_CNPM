// Người phụ trách: Lữ Chiến Tấn Sang
// UC01 Đăng ký, UC02 Đăng nhập, quên mật khẩu (MH32).
//
// Ghi chú cho Tài: đăng ký chỉ tạo NguoiDung (vai trò KH). Bản ghi KhachHang được tạo khi khách
// đặt phòng lần đầu (tìm theo KhachHang.MaND, chưa có thì tạo) – xem customer/booking service.

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const env = require('../config/env');
const NguoiDung = require('../models/NguoiDung');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const { ROLE } = require('../constants/permissions');
const { generateCode, PREFIX } = require('../utils/codeGenerator');
const { signToken } = require('../middlewares/auth');
const paramService = require('./param.service');
const roleService = require('./role.service');
const auditLogService = require('./auditLog.service');

const { AUDIT_ACTION } = auditLogService;
const BCRYPT_ROUNDS = 10;
const MAX_CODE_ATTEMPTS = 5;
const RESET_TOKEN_TTL = '15m';

// ---------------------------------------------------------------------------
// Tiện ích dùng chung với user.service
// ---------------------------------------------------------------------------

async function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

async function assertPasswordLength(plain, field = 'matKhau') {
  const min = await paramService.get('TS_TK01', 8);
  if (!plain || plain.length < min) {
    throw new AppError(ERR.AUTH_PASSWORD_TOO_SHORT, {
      message: `Mật khẩu tối thiểu ${min} ký tự`,
      details: [{ field, message: `Mật khẩu tối thiểu ${min} ký tự` }],
    });
  }
}

function toUserDto(user) {
  return {
    maND: user.maND,
    hoTen: user.hoTen,
    email: user.email,
    soDienThoai: user.soDienThoai,
    maVT: user.maVT,
    tenVT: user.tenVT,
    laNhanVien: Boolean(user.laNhanVien),
    lanDangNhapCuoi: user.lanDangNhapCuoi,
  };
}

/** Thông tin phiên gửi về client: người dùng + danh sách quyền. */
async function buildSession(user) {
  const quyen = await roleService.getPermissionList(user.maVT);
  return { user: toUserDto(user), quyen };
}

function minutesLeft(until) {
  return Math.max(1, Math.ceil((new Date(until).getTime() - Date.now()) / 60000));
}

function maskEmail(email) {
  const [local, domain] = email.split('@');
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function hashResetCode(maND, code) {
  return crypto.createHmac('sha256', env.jwt.secret).update(`${maND}:${code}`).digest('hex');
}

/** Dấu vân tay của mật khẩu hiện tại – đổi mật khẩu xong thì token đặt lại cũ hết hiệu lực. */
function passwordFingerprint(matKhauHash) {
  return crypto.createHmac('sha256', env.jwt.secret).update(matKhauHash).digest('hex').slice(0, 16);
}

// ---------------------------------------------------------------------------
// UC01 – Đăng ký
// ---------------------------------------------------------------------------

async function register({ hoTen, email, soDienThoai, matKhau }, { ip } = {}) {
  await assertPasswordLength(matKhau);

  const fieldErrors = [];
  if (await NguoiDung.existsBy('email', email)) {
    fieldErrors.push({ field: 'email', message: 'Email này đã được đăng ký' });
  }
  if (await NguoiDung.existsBy('soDienThoai', soDienThoai)) {
    fieldErrors.push({ field: 'soDienThoai', message: 'Số điện thoại này đã được đăng ký' });
  }
  if (fieldErrors.length) {
    const code = fieldErrors[0].field === 'email' ? ERR.AUTH_EMAIL_EXISTS : ERR.AUTH_PHONE_EXISTS;
    throw new AppError(code, { details: fieldErrors });
  }

  const matKhauHash = await hashPassword(matKhau);

  const user = await db.transaction(async (t) => {
    const maND = await generateCode(PREFIX.NGUOI_DUNG, t);
    const created = await NguoiDung.create(
      { maND, hoTen, email, soDienThoai, matKhau: matKhauHash, maVT: ROLE.KHACH_HANG },
      t,
    );
    await auditLogService.log(maND, AUDIT_ACTION.DANG_KY, 'NguoiDung', maND, null,
      { hoTen, email, soDienThoai, maVT: ROLE.KHACH_HANG }, { t, ip });
    return created;
  });

  return toUserDto(user);
}

// ---------------------------------------------------------------------------
// UC02 – Đăng nhập (khóa tạm sau TS_TK02 lần sai, trong TS_TK03 phút)
// ---------------------------------------------------------------------------

async function login({ email, matKhau }, { ip } = {}) {
  const user = await NguoiDung.findAuthByEmail(email);
  if (!user) throw new AppError(ERR.AUTH_INVALID_CREDENTIALS);

  if (user.trangThai === 'DA_KHOA') throw new AppError(ERR.AUTH_ACCOUNT_LOCKED);
  if (await NguoiDung.isInactiveStaff(user)) throw new AppError(ERR.AUTH_STAFF_INACTIVE);

  const { TS_TK02: maxSai, TS_TK03: phutKhoa } = await paramService.getMany(['TS_TK02', 'TS_TK03']);

  if (user.khoaDen && new Date(user.khoaDen) > new Date()) {
    const conLai = minutesLeft(user.khoaDen);
    throw new AppError(ERR.AUTH_ACCOUNT_TEMP_LOCKED, {
      message: `Tài khoản tạm khóa do nhập sai ${maxSai} lần. Thử lại sau ${conLai} phút`,
      details: { khoaDen: user.khoaDen, soPhutConLai: conLai },
    });
  }

  const ok = await bcrypt.compare(matKhau, user.matKhau);
  if (!ok) {
    const soLanSai = (user.soLanSai || 0) + 1;
    if (soLanSai >= maxSai) {
      const khoaDen = new Date(Date.now() + phutKhoa * 60000);
      await NguoiDung.update(user.maND, { soLanSai: 0, khoaDen });
      throw new AppError(ERR.AUTH_ACCOUNT_TEMP_LOCKED, {
        message: `Tài khoản tạm khóa ${phutKhoa} phút do nhập sai ${maxSai} lần`,
        details: { khoaDen, soPhutConLai: phutKhoa },
      });
    }
    await NguoiDung.update(user.maND, { soLanSai });
    const soLanConLai = maxSai - soLanSai;
    throw new AppError(ERR.AUTH_INVALID_CREDENTIALS, {
      message: `Email hoặc mật khẩu không đúng. Còn ${soLanConLai} lần thử`,
      details: { soLanConLai },
    });
  }

  await NguoiDung.update(user.maND, { soLanSai: 0, khoaDen: null, lanDangNhapCuoi: new Date() });
  await auditLogService.log(user.maND, AUDIT_ACTION.DANG_NHAP, 'NguoiDung', user.maND, null, null, { ip });

  const session = await buildSession(user);
  return { token: signToken(user), ...session };
}

// ---------------------------------------------------------------------------
// Quên mật khẩu: gửi mã 6 số -> xác nhận mã -> đặt mật khẩu mới
// ---------------------------------------------------------------------------

async function forgotPassword({ email }) {
  const user = await NguoiDung.findAuthByEmail(email);
  if (!user) {
    throw new AppError(ERR.AUTH_EMAIL_NOT_FOUND, { details: [{ field: 'email', message: 'Email chưa đăng ký tài khoản' }] });
  }
  if (user.trangThai === 'DA_KHOA') throw new AppError(ERR.AUTH_ACCOUNT_LOCKED);

  const { TS_TK04: phutHetHan, TS_TK05: giayChoGuiLai } = await paramService.getMany(['TS_TK04', 'TS_TK05']);

  if (user.lanGuiMaCuoi) {
    const daQua = Math.floor((Date.now() - new Date(user.lanGuiMaCuoi).getTime()) / 1000);
    if (daQua < giayChoGuiLai) {
      throw new AppError(ERR.AUTH_RESET_TOO_SOON, {
        message: `Vui lòng chờ ${giayChoGuiLai - daQua} giây trước khi gửi lại mã`,
        details: { conLaiGiay: giayChoGuiLai - daQua },
      });
    }
  }

  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await NguoiDung.update(user.maND, {
    maDatLai: hashResetCode(user.maND, code),
    hanMaDatLai: new Date(Date.now() + phutHetHan * 60000),
    lanGuiMaCuoi: new Date(),
    soLanNhapMaSai: 0,
  });

  // Chưa tích hợp dịch vụ gửi email: in mã ra console của server để chạy thử.
  if (!env.isTest) console.log(`[auth] Mã đặt lại mật khẩu cho ${email}: ${code}`);

  const result = { emailAn: maskEmail(email), hetHanSauGiay: phutHetHan * 60, guiLaiSauGiay: giayChoGuiLai };
  if (!env.isProduction) result.maXacNhanDev = code;
  return result;
}

async function verifyResetCode({ email, maXacNhan }) {
  const user = await NguoiDung.findAuthByEmail(email);
  const invalid = () => new AppError(ERR.AUTH_RESET_CODE_INVALID, {
    details: [{ field: 'maXacNhan', message: 'Mã xác nhận không đúng hoặc đã hết hạn' }],
  });

  if (!user || !user.maDatLai || !user.hanMaDatLai) throw invalid();
  if (new Date(user.hanMaDatLai) < new Date()) throw invalid();

  if (hashResetCode(user.maND, maXacNhan) !== user.maDatLai) {
    const soLan = (user.soLanNhapMaSai || 0) + 1;
    // Nhập sai quá nhiều thì hủy mã, phải gửi mã mới.
    await NguoiDung.update(user.maND, soLan >= MAX_CODE_ATTEMPTS
      ? { soLanNhapMaSai: 0, maDatLai: null, hanMaDatLai: null }
      : { soLanNhapMaSai: soLan });
    throw invalid();
  }

  // Mã chỉ dùng một lần. Token đặt lại gắn với mật khẩu hiện tại nên hết hiệu lực sau khi đổi.
  await NguoiDung.update(user.maND, { maDatLai: null, hanMaDatLai: null, soLanNhapMaSai: 0 });
  const resetToken = jwt.sign(
    { sub: user.maND, purpose: 'reset', pwd: passwordFingerprint(user.matKhau) },
    env.jwt.secret,
    { expiresIn: RESET_TOKEN_TTL },
  );
  return { resetToken };
}

async function resetPassword({ resetToken, matKhauMoi }, { ip } = {}) {
  let payload;
  try {
    payload = jwt.verify(resetToken, env.jwt.secret);
  } catch (_) {
    throw new AppError(ERR.AUTH_RESET_CODE_INVALID, { message: 'Phiên đặt lại mật khẩu đã hết hạn, vui lòng gửi lại mã' });
  }
  if (payload.purpose !== 'reset') throw new AppError(ERR.TOKEN_INVALID);

  const user = await NguoiDung.findAuthById(payload.sub);
  if (!user || passwordFingerprint(user.matKhau) !== payload.pwd) {
    throw new AppError(ERR.AUTH_RESET_CODE_INVALID, { message: 'Liên kết đặt lại mật khẩu đã được sử dụng' });
  }

  await assertPasswordLength(matKhauMoi, 'matKhauMoi');
  await NguoiDung.update(user.maND, {
    matKhau: await hashPassword(matKhauMoi),
    soLanSai: 0,
    khoaDen: null,
  });
  await auditLogService.log(user.maND, AUDIT_ACTION.DOI_MAT_KHAU, 'NguoiDung', user.maND, null,
    { cachThuc: 'Quên mật khẩu' }, { ip });
  return { ok: true };
}

module.exports = {
  register,
  login,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  // dùng lại ở user.service
  hashPassword,
  assertPasswordLength,
  buildSession,
  toUserDto,
};
