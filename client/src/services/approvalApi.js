import api from './api';

const approvalApi = {
  // { loai?, trangThai? ('CHO_DUYET' mặc định), page?, pageSize? }
  list: (params) => api.get('/approvals', { params }),
  get: (maYC) => api.get(`/approvals/${maYC}`),
  create: (body) => api.post('/approvals', body),
  approve: (maYC, yKien, nhaCungCap) => api.post(`/approvals/${maYC}/approve`, { yKien, nhaCungCap }),
  reject: (maYC, yKien) => api.post(`/approvals/${maYC}/reject`, { yKien }),
  returnBack: (maYC, yKien) => api.post(`/approvals/${maYC}/return`, { yKien }),
};

export default approvalApi;
