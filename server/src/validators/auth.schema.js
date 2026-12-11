// Người phụ trách: Lữ Chiến Tấn Sang
// Joi schema cho module auth (UC01, UC02, quên mật khẩu).
// Độ dài tối thiểu mật khẩu kiểm tra thêm ở service theo tham số TS_TK01.

const Joi = require('joi');

const email = Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(100).label('Email');
const phone = Joi.string()
  .trim()
  .pattern(/^0\d{9,10}$/)
  .label('Số điện thoại')
  .messages({ 'string.pattern.base': 'Số điện thoại phải có 10–11 chữ số' });
const password = Joi.string().min(6).max(64).label('Mật khẩu');

const register = Joi.object({
  hoTen: Joi.string().trim().min(2).max(100).required().label('Họ và tên'),
  email: email.required(),
  soDienThoai: phone.required(),
  matKhau: password.required(),
  xacNhanMatKhau: Joi.any()
    .valid(Joi.ref('matKhau'))
    .required()
    .label('Xác nhận mật khẩu')
    .messages({ 'any.only': 'Mật khẩu xác nhận không trùng khớp' }),
});

const login = Joi.object({
  email: email.required(),
  matKhau: Joi.string().required().label('Mật khẩu'),
});

const forgotPassword = Joi.object({
  email: email.required(),
});

const verifyResetCode = Joi.object({
  email: email.required(),
  maXacNhan: Joi.string()
    .trim()
    .pattern(/^\d{6}$/)
    .required()
    .label('Mã xác nhận')
    .messages({ 'string.pattern.base': 'Mã xác nhận gồm 6 chữ số' }),
});

const resetPassword = Joi.object({
  resetToken: Joi.string().required().label('Phiên đặt lại mật khẩu'),
  matKhauMoi: password.required().label('Mật khẩu mới'),
  xacNhanMatKhau: Joi.any()
    .valid(Joi.ref('matKhauMoi'))
    .required()
    .label('Nhập lại mật khẩu')
    .messages({ 'any.only': 'Mật khẩu nhập lại không trùng khớp' }),
});

module.exports = {
  register,
  login,
  forgotPassword,
  verifyResetCode,
  resetPassword,
  // dùng lại ở user.schema
  fields: { email, phone, password },
};
