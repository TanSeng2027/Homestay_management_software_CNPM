// Người phụ trách: Lữ Chiến Tấn Sang
// Joi schema cho module param (MH30). Kiểm tra kiểu và khoảng giá trị làm ở param.service.

const Joi = require('joi');

const idParam = Joi.object({
  id: Joi.string().trim().pattern(/^TS_[A-Z]{2}\d{2}$/).required().label('Mã tham số'),
});

const update = Joi.object({
  giaTri: Joi.alternatives(Joi.string().trim().max(100), Joi.number()).required().label('Giá trị'),
  ghiChu: Joi.string().trim().max(255).allow('', null).label('Ghi chú'),
});

module.exports = { idParam, update };
