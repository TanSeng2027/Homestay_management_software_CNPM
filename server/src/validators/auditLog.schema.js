// Người phụ trách: Lữ Chiến Tấn Sang
// Joi schema cho module auditLog (MH31).

const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).messages({
  'string.pattern.base': '{{#label}} phải có dạng YYYY-MM-DD',
});

const list = Joi.object({
  tuNgay: date.label('Từ ngày').allow(''),
  denNgay: date.label('Đến ngày').allow(''),
  maND: Joi.string().trim().max(10).allow(''),
  maCN: Joi.string().trim().pattern(/^CN\d{2}$/).allow(''),
  hanhDong: Joi.string().trim().max(20).allow(''),
  bang: Joi.string().trim().max(50).allow(''),
  q: Joi.string().trim().max(100).allow(''),
  page: Joi.number().integer().min(1),
  pageSize: Joi.number().integer().min(1).max(100),
});

const idParam = Joi.object({
  id: Joi.number().integer().min(1).required().label('Mã nhật ký'),
});

module.exports = { list, idParam };
