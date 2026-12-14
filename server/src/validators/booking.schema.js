const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).messages({ 'string.pattern.base': '{{#label}} có dạng YYYY-MM-DD' });
const phone = Joi.string().pattern(/^0\d{9,10}$/).messages({ 'string.pattern.base': 'Số điện thoại phải có 10–11 chữ số, bắt đầu bằng 0' });

const khach = Joi.object({
  hoTen: Joi.string().trim().max(100).required().label('Họ tên khách'),
  soDienThoai: phone.required().label('Số điện thoại'),
  email: Joi.string().email({ tlds: { allow: false } }).max(150).allow('', null).label('Email'),
  cccd: Joi.string().trim().uppercase().pattern(/^[A-Z0-9]{6,20}$/).allow('', null).label('CCCD/hộ chiếu')
    .messages({ 'string.pattern.base': 'CCCD/hộ chiếu gồm 6–20 chữ hoặc số' }),
  quocTich: Joi.string().max(50).allow('', null).label('Quốc tịch'),
  ghiChu: Joi.string().max(500).allow('', null).label('Ghi chú về khách'),
});

const create = Joi.object({
  maPhong: Joi.number().integer().required().label('Phòng'),
  ngayNhan: date.required().label('Ngày nhận'),
  ngayTra: date.required().label('Ngày trả'),
  soNguoiLon: Joi.number().integer().min(1).max(20).required().label('Số người lớn'),
  soTreEm: Joi.number().integer().min(0).max(20).default(0).label('Số trẻ em'),
  ghiChu: Joi.string().max(500).allow('', null).label('Ghi chú'),
  maKH: Joi.string().max(10).label('Khách cũ'),
  khach: khach.when('maKH', { is: Joi.exist(), then: Joi.optional(), otherwise: Joi.required() }),
  // Chỉ dùng khi lễ tân đặt tại quầy
  nguonDat: Joi.string().valid('TAI_QUAY', 'DIEN_THOAI'),
  thuCoc: Joi.object({
    soTien: Joi.number().integer().min(1).required().label('Tiền cọc'),
    maPT: Joi.string().valid('TIEN_MAT', 'CHUYEN_KHOAN', 'VI_DIEN_TU').required().label('Phương thức'),
  }),
});

const listQuery = Joi.object({
  trangThai: Joi.string().valid('CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_O', 'HOAN_TAT', 'DA_HUY'),
  q: Joi.string().max(100).allow(''),
  tuNgay: date,
  denNgay: date,
  maLoaiPhong: Joi.number().integer(),
  nguonDat: Joi.string().valid('WEBSITE', 'TAI_QUAY', 'DIEN_THOAI'),
  page: Joi.number().integer().min(1).default(1),
  pageSize: Joi.number().integer().min(1).max(100).default(10),
});

const mineQuery = Joi.object({ tab: Joi.string().valid('SAP_TOI', 'HOAN_TAT', 'DA_HUY').default('SAP_TOI') });

const reject = Joi.object({ lyDo: Joi.string().trim().min(3).max(500).required().label('Lý do từ chối') });

const changeRoom = Joi.object({ maPhong: Joi.number().integer().required().label('Phòng mới') });

const note = Joi.object({ ghiChuNoiBo: Joi.string().max(2000).allow('').required().label('Ghi chú nội bộ') });

const cancel = Joi.object({
  maLyDo: Joi.number().integer().required().label('Lý do hủy'),
  ghiChu: Joi.string().max(500).allow('', null).label('Ghi chú'),
});

module.exports = { create, listQuery, mineQuery, reject, changeRoom, note, cancel };
