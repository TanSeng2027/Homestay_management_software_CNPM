// Người phụ trách: Lữ Chiến Tấn Sang
// Lỗi nghiệp vụ. Service ném AppError, errorHandler trả về JSON:
//   { "error": { "code": "AUTH_EMAIL_EXISTS", "message": "Email này đã được đăng ký", "details": ... } }
//
// Hai cách gọi đều được:
//   1) Mã đăng ký sẵn trong constants/errorCodes.js (khuyên dùng):
//        throw new AppError(ERR.AUTH_EMAIL_EXISTS);
//        throw new AppError(ERR.AUTH_INVALID_CREDENTIALS, { details: { soLanConLai: 3 } });
//        throw new AppError(ERR.VALIDATION_ERROR, { message: 'Ngày trả phải sau ngày nhận' });
//   2) Kiểu ngắn (code, message, status, details) – phần của Tài, Nhân, Nam đang dùng:
//        throw new AppError('ROOM_NOT_AVAILABLE', 'Phòng đã có người đặt', 409);
//      Mã chưa đăng ký vẫn giữ nguyên code/message/status truyền vào (status mặc định 400).

const { ERROR_CODES } = require('../constants/errorCodes');

function normalizeArgs(code, arg2, arg3, arg4) {
  if (arg2 && typeof arg2 === 'object' && !Array.isArray(arg2)) return arg2;
  const options = {};
  if (typeof arg2 === 'string') options.message = arg2;
  if (typeof arg2 === 'number') options.status = arg2;
  if (typeof arg3 === 'number') options.status = arg3;
  else if (arg3 !== undefined && arg4 === undefined) options.details = arg3;
  if (arg4 !== undefined) options.details = arg4;
  return options;
}

class AppError extends Error {
  /**
   * @param {string} code  Mã lỗi (nên đăng ký trong constants/errorCodes.js)
   * @param {object|string} [options]  { message, status, details } hoặc câu báo lỗi
   * @param {number} [status]   (kiểu ngắn) HTTP status
   * @param {*}      [details]  (kiểu ngắn) dữ liệu thêm cho client
   */
  constructor(code, options, status, details) {
    const opts = normalizeArgs(code, options, status, details);
    const def = ERROR_CODES[code];
    const known = Boolean(def) || (typeof code === 'string' && Boolean(opts.message));
    const fallback = ERROR_CODES.INTERNAL_ERROR;
    super(opts.message || (def ? def.message : fallback.message));
    this.name = 'AppError';
    this.code = known ? code : 'INTERNAL_ERROR';
    this.status = opts.status || (def ? def.status : known ? 400 : fallback.status);
    this.details = opts.details;
    this.isAppError = true;
  }

  toJSON() {
    const body = { code: this.code, message: this.message };
    if (this.details !== undefined) body.details = this.details;
    return body;
  }
}

module.exports = AppError;
