const Joi = require('joi');

const paymentLine = Joi.object({
  maPT: Joi.string().valid('TIEN_MAT', 'CHUYEN_KHOAN', 'VI_DIEN_TU').required().label('Phương thức'),
  soTien: Joi.number().integer().min(1).required().label('Số tiền'),
});

const create = Joi.object({
  loai: Joi.string().valid('THU_COC', 'THANH_TOAN').required().label('Loại thanh toán'),
  maDP: Joi.string().max(10).when('loai', { is: 'THU_COC', then: Joi.required() }).label('Mã đơn'),
  maHD: Joi.string().max(10).when('loai', { is: 'THANH_TOAN', then: Joi.required() }).label('Mã hóa đơn'),
  payments: Joi.array().items(paymentLine).min(1).max(3).required().label('Các khoản thanh toán'),
  tienKhachDua: Joi.number().integer().min(0).label('Tiền khách đưa'),
  choPhepThieu: Joi.boolean().default(false),
  maPTHoan: Joi.string().valid('TIEN_MAT', 'CHUYEN_KHOAN', 'VI_DIEN_TU').label('Cách hoàn tiền'),
});

const listQuery = Joi.object({
  maDP: Joi.string().max(10),
  maHD: Joi.string().max(10),
}).or('maDP', 'maHD');

module.exports = { create, listQuery };
