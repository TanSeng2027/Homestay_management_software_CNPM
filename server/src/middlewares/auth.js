// Người phụ trách: Lữ Chiến Tấn Sang
// Xác thực JWT. Gắn req.user = { maND, hoTen, email, maVT, tenVT, vaiTro } khi token hợp lệ.
//   vaiTro là mã dài (KHACH_HANG, LE_TAN, NHAN_VIEN, QUAN_TRI) tương ứng maVT (KH, LT, NV, QTV).
//
//   const { auth, optionalAuth, requireRole } = require('../middlewares/auth');
//   const auth = require('../middlewares/auth');   // cũng được: export mặc định chính là `auth`
//   router.get('/me', auth, controller.getMe);
//   router.get('/homestays', optionalAuth, controller.search);   // khách vãng lai vẫn xem được
//   router.get('/bookings/mine', auth, requireRole(ROLE.KHACH_HANG), controller.mine);

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const NguoiDung = require('../models/NguoiDung');
const { ROLE } = require('../constants/permissions');

// maVT (KH, LT…) -> mã vai trò dài (KHACH_HANG, LE_TAN…) để code dùng user.vaiTro chạy được
const VAI_TRO_BY_MA_VT = Object.freeze(
  Object.fromEntries(Object.entries(ROLE).map(([vaiTro, maVT]) => [maVT, vaiTro])),
);

function signToken(user) {
  return jwt.sign({ sub: user.maND, maVT: user.maVT }, env.jwt.secret, {
    expiresIn: env.jwt.expiresIn,
  });
}

function readBearer(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  return type === 'Bearer' && token ? token : null;
}

async function resolveUser(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new AppError(ERR.TOKEN_EXPIRED);
    throw new AppError(ERR.TOKEN_INVALID);
  }
  if (payload.purpose) throw new AppError(ERR.TOKEN_INVALID); // token đặt lại mật khẩu không dùng để đăng nhập

  // Đọc lại từ CSDL để tài khoản bị khóa hoặc đổi vai trò có hiệu lực ngay.
  const user = await NguoiDung.findById(payload.sub);
  if (!user) throw new AppError(ERR.TOKEN_INVALID);
  if (user.trangThai === 'DA_KHOA') throw new AppError(ERR.AUTH_ACCOUNT_LOCKED);
  // Chuyển nhân viên sang nghỉ việc (MH14) có hiệu lực ngay, không đợi hết hạn token
  if (await NguoiDung.isInactiveStaff(user)) throw new AppError(ERR.AUTH_STAFF_INACTIVE);

  return {
    maND: user.maND,
    hoTen: user.hoTen,
    email: user.email,
    maVT: user.maVT,
    tenVT: user.tenVT,
    vaiTro: VAI_TRO_BY_MA_VT[user.maVT] || user.maVT,
  };
}

/** Bắt buộc đăng nhập. */
async function auth(req, res, next) {
  try {
    const token = readBearer(req);
    if (!token) throw new AppError(ERR.UNAUTHORIZED);
    req.user = await resolveUser(token);
    next();
  } catch (err) {
    next(err);
  }
}

/** Không bắt buộc đăng nhập: có token hợp lệ thì gắn req.user, không thì bỏ qua. */
async function optionalAuth(req, res, next) {
  const token = readBearer(req);
  if (!token) return next();
  try {
    req.user = await resolveUser(token);
  } catch (_) {
    req.user = undefined;
  }
  return next();
}

/** Chỉ cho các vai trò được liệt kê. Đặt sau `auth`. */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError(ERR.UNAUTHORIZED));
    if (!roles.includes(req.user.maVT)) return next(new AppError(ERR.FORBIDDEN));
    return next();
  };
}

// Export mặc định là middleware `auth`, kèm các hàm khác làm thuộc tính
// để cả `require('../middlewares/auth')` lẫn `const { auth } = require(...)` đều dùng được.
auth.auth = auth;
auth.optionalAuth = optionalAuth;
auth.requireRole = requireRole;
auth.signToken = signToken;
auth.VAI_TRO_BY_MA_VT = VAI_TRO_BY_MA_VT;

module.exports = auth;
