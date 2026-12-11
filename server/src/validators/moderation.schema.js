// Người phụ trách: Lữ Chiến Tấn Sang
// Joi schema cho module moderation (UC25 MH28, UC26 MH29).

const Joi = require('joi');

const date = Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).messages({
  'string.pattern.base': '{{#label}} phải có dạng YYYY-MM-DD',
});

const paging = {
  page: Joi.number().integer().min(1),
  pageSize: Joi.number().integer().min(1).max(100),
};

const idParam = Joi.object({
  id: Joi.string().trim().max(10).required().label('Mã'),
});

// Checklist kiểm tra ở MH28: Ảnh rõ ràng, Địa chỉ hợp lệ, Giá hợp lý, Mô tả không vi phạm
const ketQuaKiemTra = Joi.object({
  anhRoRang: Joi.boolean(),
  diaChiHopLe: Joi.boolean(),
  giaHopLy: Joi.boolean(),
  moTaHopLe: Joi.boolean(),
}).label('Kết quả kiểm tra');

const listHomestays = Joi.object({
  trangThai: Joi.string().valid('CHO_DUYET', 'DA_DUYET', 'TU_CHOI').allow(''),
  q: Joi.string().trim().max(100).allow(''),
  ...paging,
});

const approveHomestay = Joi.object({
  ketQuaKiemTra,
});

const rejectHomestay = Joi.object({
  lyDo: Joi.string().trim().min(5).max(500).required().label('Lý do từ chối'),
  ketQuaKiemTra,
});

const listReviews = Joi.object({
  soSao: Joi.number().integer().min(1).max(5),
  trangThai: Joi.string().valid('HIEN_THI', 'DA_AN', 'BI_BAO_CAO').allow(''),
  maHomestay: Joi.string().trim().max(10).allow(''),
  tuNgay: date.label('Từ ngày').allow(''),
  denNgay: date.label('Đến ngày').allow(''),
  q: Joi.string().trim().max(100).allow(''),
  ...paging,
});

const reviewVisibility = Joi.object({
  trangThai: Joi.string().valid('HIEN_THI', 'DA_AN').required().label('Trạng thái'),
  lyDo: Joi.when('trangThai', {
    is: 'DA_AN',
    then: Joi.string().trim().min(3).max(255).required(),
    otherwise: Joi.string().trim().max(255).allow('', null),
  }).label('Lý do ẩn'),
});

const deleteReview = Joi.object({
  lyDo: Joi.string().trim().min(3).max(255).required().label('Lý do vi phạm'),
});

module.exports = {
  idParam,
  listHomestays,
  approveHomestay,
  rejectHomestay,
  listReviews,
  reviewVisibility,
  deleteReview,
};
