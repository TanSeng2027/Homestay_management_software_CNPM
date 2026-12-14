const Joi = require('joi');

const listQuery = Joi.object({
  q: Joi.string().max(100).allow(''),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(10),
});

const update = Joi.object({
  hoTen: Joi.string().trim().max(100).label('Họ tên'),
  soDienThoai: Joi.string().pattern(/^0\d{9,10}$/).label('Số điện thoại')
    .messages({ 'string.pattern.base': 'Số điện thoại phải có 10–11 chữ số, bắt đầu bằng 0' }),
  email: Joi.string().email({ tlds: { allow: false } }).max(150).allow('', null).label('Email'),
  cccd: Joi.string().trim().uppercase().pattern(/^[A-Z0-9]{6,20}$/).allow('', null).label('CCCD/hộ chiếu'),
  quocTich: Joi.string().max(50).allow('', null).label('Quốc tịch'),
  ghiChu: Joi.string().max(500).allow('', null).label('Ghi chú'),
}).min(1);

module.exports = { listQuery, update };
