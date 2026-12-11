// Người phụ trách: Lữ Chiến Tấn Sang
// API module moderation: kiểm duyệt homestay (MH28), quản lý đánh giá (MH29).

import api from './api';

const moderationApi = {
  listHomestays: (params) => api.get('/moderation/homestays', { params }).then((r) => r.data),
  getHomestay: (id) => api.get(`/moderation/homestays/${id}`).then((r) => r.data),
  approveHomestay: (id, body = {}) => api.post(`/moderation/homestays/${id}/approve`, body).then((r) => r.data),
  rejectHomestay: (id, body) => api.post(`/moderation/homestays/${id}/reject`, body).then((r) => r.data),

  listReviews: (params) => api.get('/moderation/reviews', { params }).then((r) => r.data),
  setReviewVisibility: (id, body) => api.patch(`/moderation/reviews/${id}/visibility`, body).then((r) => r.data),
  deleteReview: (id, lyDo) => api.delete(`/moderation/reviews/${id}`, { data: { lyDo } }).then((r) => r.data),
};

export default moderationApi;
