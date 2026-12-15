const Joi = require('joi');

const time = Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d$/).messages({
  'string.pattern.base': '{{#label}} phải có dạng HH:mm',
});

const fields = {
  tenHomestay: Joi.string().trim().max(150).label('Tên Homestay'),
  diaChi: Joi.string().trim().max(255).label('Địa chỉ'),
  khuVuc: Joi.string().trim().max(100).allow('', null).label('Khu vực'),
  moTa: Joi.string().allow('', null).max(5000).label('Mô tả'),
  gioNhanPhong: time.label('Giờ nhận phòng'),
  gioTraPhong: time.label('Giờ trả phòng'),
  // 9–11 chữ số, cho phép cách nhóm bằng khoảng trắng, dấu chấm, gạch nối (vd 0263 3 888 999 như dữ liệu mẫu)
  hotline: Joi.string().trim().pattern(/^(?:\d[\s.-]?){8,10}\d$/).allow('', null).label('Hotline'),
  tienNghi: Joi.array().items(Joi.string().max(30)).max(30).label('Tiện nghi'),
  hinhAnh: Joi.array()
    .items(Joi.object({ duongDan: Joi.string().required(), laAnhBia: Joi.boolean().default(false) }))
    .max(20)
    .label('Hình ảnh'),
};

const create = Joi.object({
  ...fields,
  tenHomestay: fields.tenHomestay.required(),
  diaChi: fields.diaChi.required(),
});

const update = Joi.object(fields).min(1);

module.exports = { create, update };
