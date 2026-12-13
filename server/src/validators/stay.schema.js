const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

const checkIn = Joi.object({
  maDP: Joi.string().max(10).required().label('Mã đơn'),
  cccd: Joi.string().trim().uppercase().pattern(/^[A-Z0-9]{6,20}$/).required().label('CCCD/hộ chiếu')
    .messages({ 'string.pattern.base': 'CCCD/hộ chiếu gồm 6–20 chữ hoặc số' }),
  daDoiChieu: Joi.boolean().valid(true).required().label('Đã đối chiếu giấy tờ')
    .messages({ 'any.only': 'Cần đối chiếu giấy tờ trước khi nhận phòng' }),
  daNhanCoc: Joi.boolean().valid(true).required().label('Đã nhận tiền cọc')
    .messages({ 'any.only': 'Cần xác nhận đã nhận tiền cọc' }),
  maPhong: Joi.number().integer().label('Phòng thực tế'),
  thuCoc: Joi.object({
    soTien: Joi.number().integer().min(1).required().label('Tiền cọc thu thêm'),
    maPT: Joi.string().valid('TIEN_MAT', 'CHUYEN_KHOAN', 'VI_DIEN_TU').required().label('Phương thức'),
  }),
});

const todayQuery = Joi.object({ ngay: date });
const activeQuery = Joi.object({ q: Joi.string().max(50).allow('') });
const suggestionQuery = Joi.object({ maDP: Joi.string().max(10).required() });

const recordServices = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        maDV: Joi.number().integer().required().label('Dịch vụ'),
        soLuong: Joi.number().integer().min(1).max(100).required().label('Số lượng'),
        ghiChu: Joi.string().max(255).allow('', null).label('Ghi chú'),
      }),
    )
    .min(1)
    .required()
    .label('Danh sách dịch vụ'),
  thoiGian: Joi.date().iso().label('Thời gian'),
});

const usageQuery = Joi.object({ ngay: date, chiCuaToi: Joi.boolean() });

const updateUsage = Joi.object({
  soLuong: Joi.number().integer().min(1).max(100).label('Số lượng'),
  ghiChu: Joi.string().max(255).allow('', null).label('Ghi chú'),
}).min(1);

module.exports = { checkIn, todayQuery, activeQuery, suggestionQuery, recordServices, usageQuery, updateUsage };
