// Người phụ trách: Lữ Chiến Tấn Sang
// API module auth (UC01, UC02, MH32). Mỗi hàm trả về body { data, message? }.

import api from './api';

const authApi = {
  register: (body) => api.post('/auth/register', body).then((r) => r.data),
  login: (body) => api.post('/auth/login', body).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  verifyResetCode: (email, maXacNhan) =>
    api.post('/auth/verify-reset-code', { email, maXacNhan }).then((r) => r.data),
  resetPassword: (body) => api.post('/auth/reset-password', body).then((r) => r.data),
};

export default authApi;
