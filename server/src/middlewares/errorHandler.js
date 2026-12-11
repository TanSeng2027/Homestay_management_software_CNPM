// Người phụ trách: Lữ Chiến Tấn Sang
// Bắt lỗi chung. Mọi lỗi trả về dạng:
//   HTTP <status>  { "error": { "code": "...", "message": "...", "details"?: ... } }
// Controller chỉ cần `next(err)` (hoặc dùng asyncHandler), không tự res.status(500).

const AppError = require('../utils/AppError');
const { ERR } = require('../constants/errorCodes');
const env = require('../config/env');

/** Route không tồn tại – đặt sau tất cả route. */
function notFound(req, res, next) {
  next(new AppError(ERR.ROUTE_NOT_FOUND, { details: { method: req.method, path: req.originalUrl } }));
}

/** Đổi lỗi thư viện (MySQL, body-parser…) sang AppError. */
function normalize(err) {
  if (err && err.isAppError) return err;

  // MySQL: trùng khóa UNIQUE
  if (err && err.code === 'ER_DUP_ENTRY') {
    return new AppError(ERR.DUPLICATE_ENTRY, { details: { sqlMessage: err.sqlMessage } });
  }
  // MySQL: vi phạm khóa ngoại / CHECK
  if (err && ['ER_NO_REFERENCED_ROW_2', 'ER_ROW_IS_REFERENCED_2', 'ER_CHECK_CONSTRAINT_VIOLATED'].includes(err.code)) {
    return new AppError(ERR.VALIDATION_ERROR, {
      message: 'Dữ liệu tham chiếu không hợp lệ hoặc đang được sử dụng',
      details: env.isProduction ? undefined : { sqlMessage: err.sqlMessage },
    });
  }
  // JSON gửi lên sai cú pháp
  if (err && err.type === 'entity.parse.failed') {
    return new AppError(ERR.VALIDATION_ERROR, { message: 'Dữ liệu gửi lên không phải JSON hợp lệ' });
  }
  if (err && err.type === 'entity.too.large') {
    return new AppError(ERR.VALIDATION_ERROR, { message: 'Dữ liệu gửi lên quá lớn' });
  }
  return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const appErr = normalize(err);

  if (appErr) {
    return res.status(appErr.status).json({ error: appErr.toJSON() });
  }

  // Lỗi không lường trước: ghi log đầy đủ, chỉ trả câu chung cho client.
  if (!env.isTest) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
  }
  const body = { code: ERR.INTERNAL_ERROR, message: 'Lỗi máy chủ, vui lòng thử lại sau' };
  if (!env.isProduction && err) body.details = { message: err.message };
  return res.status(500).json({ error: body });
}

/** Bọc controller async để lỗi tự chuyển sang errorHandler. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { notFound, errorHandler, asyncHandler };
