import api from './api';

const handoverApi = {
  summary: (params) => api.get('/handovers/summary', { params }),
  list: (params) => api.get('/handovers', { params }),
  pending: () => api.get('/handovers/pending'),
  create: (body) => api.post('/handovers', body),
  accept: (maGC, ghiChu) => api.post(`/handovers/${maGC}/accept`, { ghiChu }),
  report: (maGC, ghiChu) => api.post(`/handovers/${maGC}/report`, { ghiChu }),
};

export default handoverApi;
