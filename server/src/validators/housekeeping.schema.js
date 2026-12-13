const Joi = require('joi');

const finish = Joi.object({
  ketQua: Joi.string().valid('DAT', 'HU_HONG').required().label('Kết quả kiểm tra'),
  checklist: Joi.array().items(Joi.object({ ten: Joi.string().max(100).required(), dat: Joi.boolean().allow(null) })).max(30),
  moTaHuHong: Joi.string().max(1000).allow('', null).label('Mô tả hư hỏng'),
  phiDenBu: Joi.number().integer().min(0).default(0).label('Phí đền bù đề xuất'),
  minibar: Joi.array()
    .items(Joi.object({ maDV: Joi.number().integer().required(), soLuong: Joi.number().integer().min(0).max(50).required() }))
    .max(20)
    .label('Minibar đã dùng'),
});

module.exports = { finish };
