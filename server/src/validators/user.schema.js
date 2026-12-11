// Người phụ trách: Lữ Chiến Tấn Sang
// Joi schema cho module user (UC03 hồ sơ, UC04 tài khoản).

const Joi = require('joi');
const { fields } = require('./auth.schema');

const ROLE_CODES = ['KH', 'LT', 'BP', 'FB', 'KT', 'QL', 'CH', 'QTV'];

const hoTen = Joi.string().trim().min(2).max(100).label('Họ và tên');
const maVT = Joi.string().valid(...ROLE_CODES).label('Vai trò');

const updateMe = Joi.object({
  hoTen: hoTen.required(),
  soDienThoai: fields.phone.required(),
});

const changePassword = Joi.object({
  matKhauHienTai: Joi.string().required().label('Mật khẩu hiện tại'),
  matKhauMoi: fields.password.required().label('Mật khẩu mới'),
  xacNhanMatKhau: Joi.any()
    .valid(Joi.ref('matKhauMoi'))
    .required()
    .label('Nhập lại mật khẩu mới')
    .messages({ 'any.only': 'Mật khẩu nhập lại không trùng khớp' }),
});

const list = Joi.object({
  q: Joi.string().trim().max(100).allow(''),
  maVT: maVT.allow(''),
  trangThai: Joi.string().valid('HOAT_DONG', 'DA_KHOA').allow(''),
  page: Joi.number().integer().min(1),
  pageSize: Joi.number().integer().min(1).max(100),
});

const idParam = Joi.object({
  id: Joi.string().trim().max(10).required().label('Mã người dùng'),
});

const create = Joi.object({
  hoTen: hoTen.required(),
  email: fields.email.required(),
  soDienThoai: fields.phone.required(),
  maVT: maVT.required(),
  matKhau: fields.password.allow('', null),
});

const update = Joi.object({
  hoTen,
  email: fields.email,
  soDienThoai: fields.phone,
  maVT,
}).min(1);

const lock = Joi.object({
  lyDo: Joi.string().trim().max(255).allow('', null).label('Lý do khóa'),
});

module.exports = { updateMe, changePassword, list, idParam, create, update, lock };
