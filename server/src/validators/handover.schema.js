const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);
const summaryQuery = Joi.object({ maCa: Joi.string().max(10), ngay: date }).and('maCa', 'ngay');
const create = Joi.object({
  maCa: Joi.string().max(10).required().label('Ca'),
  ngay: date.required().label('Ngày'),
  nguoiNhan: Joi.string().max(10).required().label('Người nhận'),
  tienMatThucDem: Joi.number().integer().min(0).required().label('Tiền thực đếm'),
  noiDung: Joi.string().trim().min(3).max(3000).required().label('Nội dung bàn giao'),
  giaiTrinh: Joi.string().max(1000).allow('', null).label('Giải trình'),
});
const respond = Joi.object({ ghiChu: Joi.string().max(500).allow('', null).label('Ghi chú') });
const listQuery = Joi.object({ tuNgay: date, denNgay: date });

module.exports = { summaryQuery, create, respond, listQuery };
