// Người phụ trách: Nguyễn Đức Trọng
// Joi schema cho module search (UC05 tìm homestay, UC06 xem chi tiết).

const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).messages({ 'string.pattern.base': '{{#label}} phải có dạng YYYY-MM-DD' });

// GET /homestays?diaDiem&ngayNhan&ngayTra&soKhach&giaMin&giaMax&tienNghi&soSao&sapXep&page&pageSize
const search = Joi.object({
  diaDiem: Joi.string().trim().max(100).allow('').label('Địa điểm'),
  ngayNhan: date.label('Ngày nhận phòng'),
  ngayTra: date.label('Ngày trả phòng'),
  soKhach: Joi.number().integer().min(1).max(30).label('Số khách'),
  giaMin: Joi.number().min(0).label('Giá thấp nhất'),
  giaMax: Joi.number().min(0).label('Giá cao nhất'),
  // Nhiều tiện nghi cách nhau dấu phẩy: tienNghi=Wifi,Bếp ăn
  tienNghi: Joi.string().trim().max(300).allow('').label('Tiện nghi'),
  soSao: Joi.number().integer().min(1).max(5).label('Số sao'),
  sapXep: Joi.string().valid('phu_hop', 'gia_tang', 'gia_giam', 'danh_gia').default('phu_hop').label('Sắp xếp'),
  page: Joi.number().integer().min(1),
  pageSize: Joi.number().integer().min(1).max(100),
})
  .and('ngayNhan', 'ngayTra')
  .messages({ 'object.and': 'Cần chọn cả ngày nhận và ngày trả phòng' });

const idParam = Joi.object({
  id: Joi.string().trim().max(10).required().label('Mã homestay'),
});

// GET /homestays/:id?ngayNhan&ngayTra&soKhach – có ngày thì đánh dấu phòng nào còn trống
const detailQuery = Joi.object({
  ngayNhan: date.label('Ngày nhận phòng'),
  ngayTra: date.label('Ngày trả phòng'),
  soKhach: Joi.number().integer().min(1).max(30).label('Số khách'),
})
  .and('ngayNhan', 'ngayTra')
  .messages({ 'object.and': 'Cần chọn cả ngày nhận và ngày trả phòng' });

module.exports = { search, idParam, detailQuery };
