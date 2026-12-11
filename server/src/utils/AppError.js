// Người phụ trách: Lữ Chiến Tấn Sang
// Lỗi nghiệp vụ. Service ném AppError, errorHandler trả về JSON:
//   { "error": { "code": "AUTH_EMAIL_EXISTS", "message": "Email này đã được đăng ký", "details": ... } }
//
// Ví dụ:
//   const AppError = require('../utils/AppError');
//   const { ERR } = require('../constants/errorCodes');
//   throw new AppError(ERR.AUTH_EMAIL_EXISTS);
//   throw new AppError(ERR.AUTH_INVALID_CREDENTIALS, { details: { soLanConLai: 3 } });
//   throw new AppError(ERR.VALIDATION_ERROR, { message: 'Ngày trả phải sau ngày nhận' });

const { ERROR_CODES } = require('../constants/errorCodes');

class AppError extends Error {
  /**
   * @param {string} code  Mã trong constants/errorCodes.js
   * @param {object} [options]
   * @param {string} [options.message]  Ghi đè câu báo mặc định
   * @param {number} [options.status]   Ghi đè HTTP status mặc định
   * @param {*}      [options.details]  Dữ liệu thêm cho client (lỗi từng ô, số lần thử còn lại…)
   */
  constructor(code, options = {}) {
    const def = ERROR_CODES[code] || ERROR_CODES.INTERNAL_ERROR;
    super(options.message || def.message);
    this.name = 'AppError';
    this.code = ERROR_CODES[code] ? code : 'INTERNAL_ERROR';
    this.status = options.status || def.status;
    this.details = options.details;
    this.isAppError = true;
  }

  toJSON() {
    const body = { code: this.code, message: this.message };
    if (this.details !== undefined) body.details = this.details;
    return body;
  }
}

module.exports = AppError;
