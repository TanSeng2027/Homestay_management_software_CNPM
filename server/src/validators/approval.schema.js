const Joi = require('joi');

const TYPES = ['HOAN_TIEN', 'DEN_BU', 'GIAM_GIA', 'DOI_CHINH_SACH_GIA', 'GIA_HAN', 'VAT_TU', 'DOI_CA'];

const listQuery = Joi.object({
  loai: Joi.string().valid(...TYPES),
  trangThai: Joi.string().valid('CHO_DUYET', 'DA_DUYET', 'TU_CHOI', 'TRA_VE', '').default('CHO_DUYET'),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(50),
});

// Yêu cầu tạo trực tiếp từ màn hình (các loại khác do module nghiệp vụ tự tạo)
const create = Joi.object({
  loai: Joi.string().valid('DOI_CHINH_SACH_GIA').required().label('Loại yêu cầu'),
  maThamChieu: Joi.string().max(20).required().label('Đối tượng'),
  soTien: Joi.number().integer().min(0).default(0).label('Số tiền'),
  lyDo: Joi.string().trim().min(3).max(500).required().label('Lý do'),
  duLieu: Joi.object().unknown(true),
});

const decide = Joi.object({
  yKien: Joi.string().trim().max(500).allow('', null).label('Ý kiến người duyệt'),
  nhaCungCap: Joi.string().trim().max(150).allow('', null).label('Nhà cung cấp'), // khi duyệt bổ sung vật tư
});

module.exports = { listQuery, create, decide, TYPES };
