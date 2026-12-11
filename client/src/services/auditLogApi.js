// Người phụ trách: Lữ Chiến Tấn Sang
// API module auditLog (MH31) – chỉ đọc và xuất CSV.

import api, { downloadFile } from './api';

const auditLogApi = {
  list: (params) => api.get('/audit-logs', { params }).then((r) => r.data),
  detail: (id) => api.get(`/audit-logs/${id}`).then((r) => r.data),
  exportCsv: (params) => downloadFile('/audit-logs/export', params, 'nhat-ky-he-thong.csv'),
};

export default auditLogApi;
