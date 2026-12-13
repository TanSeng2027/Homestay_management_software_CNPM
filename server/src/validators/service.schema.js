const Joi = require('joi');

const GROUPS = ['AN_UONG', 'DI_CHUYEN', 'GIAT_UI', 'TOUR', 'KHAC'];
// Mã hạng mục doanh thu, khớp bảng HangMucDoanhThu của Nam (báo cáo thuế)
const REVENUE_CATEGORIES = ['AN_UONG', 'THUE_XE', 'GIAT_UI', 'TOUR', 'KHAC'];

const fields = {
  tenDV: Joi.string().trim().max(150).label('Tên dịch vụ'),
  nhomDV: Joi.string().valid(...GROUPS).label('Nhóm'),
  donViTinh: Joi.string().trim().max(30).label('Đơn vị'),
  donGia: Joi.number().integer().min(1).label('Đơn giá'),
  maHangMuc: Joi.string().valid(...REVENUE_CATEGORIES).label('Hạng mục doanh thu'),
  moTa: Joi.string().max(500).allow('', null).label('Mô tả'),
  hinhAnh: Joi.string().max(255).allow('', null).label('Ảnh'),
  dangCungCap: Joi.boolean().label('Trạng thái'),
};

const create = Joi.object({
  ...fields,
  tenDV: fields.tenDV.required(),
  nhomDV: fields.nhomDV.required(),
  donViTinh: fields.donViTinh.required(),
  donGia: fields.donGia.required(),
  maHangMuc: fields.maHangMuc.required(),
});

const update = Joi.object(fields).min(1);

const listQuery = Joi.object({
  nhomDV: Joi.string().valid(...GROUPS),
  dangCungCap: Joi.boolean(),
  q: Joi.string().max(100).allow(''),
});

module.exports = { create, update, listQuery, GROUPS, REVENUE_CATEGORIES };
