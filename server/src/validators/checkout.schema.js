const Joi = require('joi');

const preview = Joi.object({ giamGia: Joi.number().integer().min(0).label('Giảm giá') });

const createInvoice = Joi.object({
  giamGia: Joi.number().integer().min(0).default(0).label('Giảm giá'),
  lyDoGiamGia: Joi.string().max(255).allow('', null).label('Lý do giảm giá'),
  ghiChu: Joi.string().max(500).allow('', null).label('Ghi chú hóa đơn'),
  tenCongTy: Joi.string().max(200).allow('', null).label('Tên công ty'),
  maSoThue: Joi.string().pattern(/^\d{10}(-\d{3})?$/).allow('', null).label('Mã số thuế')
    .messages({ 'string.pattern.base': 'Mã số thuế gồm 10 số hoặc 10 số kèm -xxx' }),
  diaChi: Joi.string().max(255).allow('', null).label('Địa chỉ xuất hóa đơn'),
});

const nights = Joi.object({
  soDem: Joi.number().integer().min(1).required().label('Số đêm tính tiền'),
  ghiChu: Joi.string().max(255).allow('', null).label('Ghi chú'),
});

const lateCheckout = Joi.object({
  soPhut: Joi.number().integer().min(1).max(24 * 60).required().label('Số phút quá giờ'),
  phiDeXuat: Joi.number().integer().min(0).default(0).label('Phí đề xuất'),
  ghiChu: Joi.string().max(255).allow('', null).label('Ghi chú'),
});

module.exports = { preview, createInvoice, nights, lateCheckout };
