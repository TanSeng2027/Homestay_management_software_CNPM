const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/);
const fields = {
  maVT: Joi.string().trim().uppercase().pattern(/^[A-Z0-9]{2,10}$/).label('Mã vật tư'),
  tenVT: Joi.string().trim().max(150).label('Tên vật tư'),
  maLoaiVT: Joi.string().max(20).label('Loại'),
  donViTinh: Joi.string().trim().max(30).label('Đơn vị'),
  nguongToiThieu: Joi.number().integer().min(0).label('Ngưỡng tối thiểu'),
  donGia: Joi.number().integer().min(0).label('Đơn giá'),
  dangDung: Joi.boolean(),
};

const create = Joi.object({ ...fields, tenVT: fields.tenVT.required(), maLoaiVT: fields.maLoaiVT.required(), donViTinh: fields.donViTinh.required() });
const update = Joi.object({ ...fields, maVT: Joi.forbidden() }).min(1);
const listQuery = Joi.object({ maLoaiVT: Joi.string().max(20), q: Joi.string().max(50).allow('') });

const line = Joi.object({
  maVT: Joi.string().max(10).required().label('Vật tư'),
  soLuong: Joi.number().integer().min(1).max(100000).required().label('Số lượng'),
  donGia: Joi.number().integer().min(0).label('Đơn giá'),
});

const importStock = Joi.object({
  nhaCungCap: Joi.string().trim().min(2).max(150).required().label('Nhà cung cấp'),
  items: Joi.array().items(line).min(1).max(50).required().label('Danh sách vật tư'),
  ghiChu: Joi.string().max(255).allow('', null),
});

const exportStock = Joi.object({
  maPhong: Joi.number().integer().required().label('Phòng'),
  items: Joi.array().items(line).min(1).max(50).required().label('Danh sách vật tư'),
  ghiChu: Joi.string().max(255).allow('', null),
});

const movementQuery = Joi.object({
  loai: Joi.string().valid('NHAP', 'XUAT'),
  maVT: Joi.string().max(10),
  tuNgay: date,
  denNgay: date,
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(20),
});

const topQuery = Joi.object({ thang: Joi.string().pattern(/^\d{4}-\d{2}$/) });

const request = Joi.object({
  maVT: Joi.string().max(10).required().label('Vật tư'),
  soLuong: Joi.number().integer().min(1).max(100000).required().label('Số lượng đề xuất'),
  lyDo: Joi.string().trim().min(3).max(300).required().label('Lý do'),
});

const requestQuery = Joi.object({ chiCuaToi: Joi.boolean(), trangThai: Joi.string().valid('CHO_DUYET', 'DA_DUYET', 'TU_CHOI', 'TRA_VE') });
const decide = Joi.object({
  yKien: Joi.string().max(500).allow('', null),
  nhaCungCap: Joi.string().trim().max(150).allow('', null).label('Nhà cung cấp'), // bắt buộc khi duyệt
});

module.exports = { create, update, listQuery, importStock, exportStock, movementQuery, topQuery, request, requestQuery, decide };
