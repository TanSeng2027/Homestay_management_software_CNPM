// Người phụ trách: Lữ Chiến Tấn Sang
// API module param (MH30). listPublic() không cần đăng nhập: TS_TK01, TS_DP01, TS_DP02…

import api from './api';

const paramApi = {
  list: () => api.get('/params').then((r) => r.data),
  listPublic: () => api.get('/params/public').then((r) => r.data),
  update: (maTS, body) => api.put(`/params/${maTS}`, body).then((r) => r.data),
};

export default paramApi;
