// Người phụ trách: Lữ Chiến Tấn Sang
// API module user: hồ sơ cá nhân (/me) và quản lý tài khoản (/users).

import api from './api';

const userApi = {
  // UC03
  getMe: () => api.get('/me', { skipAuthExpired: true }).then((r) => r.data),
  updateMe: (body) => api.put('/me', body).then((r) => r.data),
  changePassword: (body) => api.put('/me/password', body).then((r) => r.data),

  // UC04
  list: (params) => api.get('/users', { params }).then((r) => r.data),
  detail: (id) => api.get(`/users/${id}`).then((r) => r.data),
  create: (body) => api.post('/users', body).then((r) => r.data),
  update: (id, body) => api.put(`/users/${id}`, body).then((r) => r.data),
  lock: (id, lyDo) => api.patch(`/users/${id}/lock`, { lyDo }).then((r) => r.data),
  unlock: (id) => api.patch(`/users/${id}/unlock`).then((r) => r.data),
};

export default userApi;
