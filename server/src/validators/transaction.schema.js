const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);

const listQuery = Joi.object({
  tuNgay: date,
  denNgay: date,
  loai: Joi.string().valid('THU_COC', 'THANH_TOAN', 'HOAN_TIEN'),
  maPT: Joi.string().valid('TIEN_MAT', 'CHUYEN_KHOAN', 'VI_DIEN_TU'),
  trangThaiDoiSoat: Joi.string().valid('CHO_DOI_SOAT', 'DA_KHOP', 'SAI_LECH'),
  q: Joi.string().max(30).allow(''),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(20),
});

const reconcile = Joi.object({
  maGDs: Joi.array().items(Joi.string().max(30)).min(1).max(200).required().label('Giao dịch'),
  trangThai: Joi.string().valid('DA_KHOP', 'SAI_LECH').required().label('Kết quả đối soát'),
  ghiChu: Joi.string().max(500).allow('', null).label('Ghi chú'),
});

const refundQuery = Joi.object({ trangThaiXuLy: Joi.string().valid('CHO_XU_LY', 'DA_XU_LY').default('CHO_XU_LY') });

const refund = Joi.object({
  maYC: Joi.number().integer().required().label('Yêu cầu hoàn tiền'),
  maPT: Joi.string().valid('TIEN_MAT', 'CHUYEN_KHOAN', 'VI_DIEN_TU').required().label('Cách hoàn'),
  ghiChu: Joi.string().max(255).allow('', null),
});

module.exports = { listQuery, reconcile, refundQuery, refund };
