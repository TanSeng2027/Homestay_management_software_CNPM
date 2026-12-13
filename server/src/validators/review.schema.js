// Người phụ trách: Nguyễn Đức Trọng
// Joi schema cho module review (UC24 đánh giá sau lưu trú).

const Joi = require('joi');

const maDP = Joi.string().trim().max(10).required().label('Mã đơn đặt phòng');

const bookingParam = Joi.object({ maDP });

// POST /reviews
// Độ dài tối đa của ý kiến (TS_DG01) và đủ tiêu chí được service kiểm tra theo dữ liệu trong CSDL.
const create = Joi.object({
  maDP,
  soSao: Joi.number().integer().min(1).max(5).required().label('Số sao'),
  yKien: Joi.string().trim().max(5000).allow('').label('Ý kiến'),
  chiTiet: Joi.array()
    .items(
      Joi.object({
        maTieuChi: Joi.string().trim().max(5).required().label('Tiêu chí'),
        maMucDo: Joi.string().trim().max(20).required().label('Mức độ hài lòng'),
      }),
    )
    .min(1)
    .unique('maTieuChi')
    .required()
    .label('Đánh giá theo tiêu chí'),
});

module.exports = { bookingParam, create };
