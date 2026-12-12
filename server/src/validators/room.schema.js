const Joi = require('joi');

const money = Joi.number().integer().min(1);
const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).messages({ 'string.pattern.base': '{{#label}} có dạng YYYY-MM-DD' });

const roomTypeFields = {
  maHomestay: Joi.number().integer().label('Homestay'),
  tenLoaiPhong: Joi.string().trim().max(100).label('Tên loại phòng'),
  sucChua: Joi.number().integer().min(1).max(20).label('Sức chứa tối đa'),
  giaCoBan: money.label('Giá cơ bản'),
  dienTich: Joi.number().min(0).allow(null).label('Diện tích'),
  loaiGiuong: Joi.string().max(100).allow('', null).label('Loại giường'),
  tienNghi: Joi.array().items(Joi.string().max(30)).label('Tiện nghi'),
  hinhAnh: Joi.string().max(255).allow('', null).label('Ảnh'),
  moTa: Joi.string().max(2000).allow('', null).label('Mô tả'),
};

const createRoomType = Joi.object({
  ...roomTypeFields,
  maHomestay: roomTypeFields.maHomestay.required(),
  tenLoaiPhong: roomTypeFields.tenLoaiPhong.required(),
  sucChua: roomTypeFields.sucChua.required(),
  giaCoBan: roomTypeFields.giaCoBan.required(),
});
const updateRoomType = Joi.object(roomTypeFields).min(1);

const roomFields = {
  soPhong: Joi.string().trim().uppercase().pattern(/^[A-Z0-9-]{2,10}$/).label('Mã phòng'),
  maLoaiPhong: Joi.number().integer().label('Loại phòng'),
  tang: Joi.number().integer().min(0).max(50).label('Tầng'),
  sucChua: Joi.number().integer().min(1).max(20).label('Sức chứa'),
  giaPhong: money.label('Giá/đêm'),
  moTa: Joi.string().max(500).allow('', null).label('Mô tả'),
};

const createRoom = Joi.object({
  ...roomFields,
  soPhong: roomFields.soPhong.required(),
  maLoaiPhong: roomFields.maLoaiPhong.required(),
  sucChua: roomFields.sucChua.required(),
  giaPhong: roomFields.giaPhong.required(),
});
const updateRoom = Joi.object(roomFields).min(1);

const changeStatus = Joi.object({
  trangThai: Joi.string().valid('SAN_SANG', 'BAO_TRI', 'CHO_DON').required().label('Trạng thái'),
});

const availabilityQuery = Joi.object({
  ngayNhan: date.required().label('Ngày nhận'),
  ngayTra: date.required().label('Ngày trả'),
  soKhach: Joi.number().integer().min(1).label('Số khách'),
  maHomestay: Joi.number().integer(),
  maLoaiPhong: Joi.number().integer(),
});

const calendarQuery = Joi.object({
  tuNgay: date.label('Từ ngày'),
  soNgay: Joi.number().integer().min(1).max(31).default(14),
  maHomestay: Joi.number().integer(),
});

const roomListQuery = Joi.object({
  maHomestay: Joi.number().integer(),
  maLoaiPhong: Joi.number().integer(),
  trangThai: Joi.string().max(20),
  q: Joi.string().max(20).allow(''),
});

module.exports = {
  createRoomType,
  updateRoomType,
  createRoom,
  updateRoom,
  changeStatus,
  availabilityQuery,
  calendarQuery,
  roomListQuery,
};
