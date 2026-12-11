// Người phụ trách: Lữ Chiến Tấn Sang
// API module role: vai trò và ma trận phân quyền (MH05).

import api from './api';

const roleApi = {
  list: () => api.get('/roles').then((r) => r.data),
  getPermissions: (maVT) => api.get(`/roles/${maVT}/permissions`).then((r) => r.data),
  updatePermissions: (maVT, quyen) => api.put(`/roles/${maVT}/permissions`, { quyen }).then((r) => r.data),
};

export default roleApi;
