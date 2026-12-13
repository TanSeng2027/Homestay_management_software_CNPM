const Joi = require('joi');

const listQuery = Joi.object({
  q: Joi.string().max(50).allow(''),
  trangThai: Joi.string().valid('CHO_THANH_TOAN', 'DA_THANH_TOAN', 'DA_HUY'),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(20),
});

module.exports = { listQuery };
