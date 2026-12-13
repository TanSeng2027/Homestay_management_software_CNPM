// Người phụ trách: Nguyễn Đức Trọng
// Gọi API UC24 – đánh giá sau lưu trú.
import api from './api';

const reviewApi = {
  /** Tiêu chí, mức độ hài lòng, số ký tự tối đa, số ngày hạn. */
  criteria: () => api.get('/reviews/criteria').then((r) => r.data.data),

  /** Đơn có được đánh giá không: { duocDanhGia, lyDo, hanDanhGia, don, danhGia } */
  eligibility: (maDP) => api.get(`/reviews/eligibility/${encodeURIComponent(maDP)}`).then((r) => r.data.data),

  /** body: { maDP, soSao, yKien, chiTiet: [{ maTieuChi, maMucDo }] } */
  create: (body) => api.post('/reviews', body).then((r) => r.data),
};

export default reviewApi;
