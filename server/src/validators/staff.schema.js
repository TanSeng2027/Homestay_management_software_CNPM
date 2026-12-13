const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).messages({ 'string.pattern.base': '{{#label}} có dạng YYYY-MM-DD' });
const ROLES = ['LE_TAN', 'BUONG_PHONG', 'PHUC_VU', 'KE_TOAN', 'QUAN_LY'];

const fields = {
  maND: Joi.string().trim().max(10).allow(null, '').label('Tài khoản đăng nhập'), // NguoiDung.MaND, vd ND000004
  hoTen: Joi.string().trim().max(100).label('Họ tên'),
  chucVu: Joi.string().valid(...ROLES).label('Chức vụ'),
  soDienThoai: Joi.string().pattern(/^0\d{9,10}$/).allow('', null).label('Số điện thoại'),
  email: Joi.string().email().max(150).allow('', null).label('Email'),
  ngayVaoLam: date.allow(null).label('Ngày vào làm'),
  dangLamViec: Joi.boolean().label('Đang làm việc'),
};

const createStaff = Joi.object({ ...fields, hoTen: fields.hoTen.required(), chucVu: fields.chucVu.required() });
const updateStaff = Joi.object(fields).min(1);
const staffQuery = Joi.object({ q: Joi.string().max(50).allow(''), chucVu: Joi.string().valid(...ROLES), dangLamViec: Joi.boolean() });

const scheduleQuery = Joi.object({ tuNgay: date.label('Từ ngày') });
const assign = Joi.object({
  maNV: Joi.string().max(10).required().label('Nhân viên'),
  maCa: Joi.string().max(10).required().label('Ca'),
  ngay: date.required().label('Ngày'),
});
const copyWeek = Joi.object({ tuNgay: date.required().label('Tuần') });

const myQuery = Joi.object({ thang: Joi.string().pattern(/^\d{4}-\d{2}$/).label('Tháng') });
const reportQuery = Joi.object({ tuNgay: date, denNgay: date });
const shiftChange = Joi.object({
  ngay: date.required().label('Ngày'),
  maCa: Joi.string().max(10).required().label('Ca'),
  lyDo: Joi.string().trim().min(3).max(300).required().label('Lý do'),
});

module.exports = { createStaff, updateStaff, staffQuery, scheduleQuery, assign, copyWeek, myQuery, reportQuery, shiftChange, ROLES };
