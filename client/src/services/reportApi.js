import api from './api';

const reportApi = {
  // ky: 'NGAY' | 'THANG' | 'NAM'; giaTri: '2026-10-08' | '2026-10' | '2026'
  revenue: (ky, giaTri) => api.get('/reports/revenue', { params: { ky, giaTri } }),
  tax: (ky, giaTri) => api.get('/reports/tax', { params: { ky, giaTri } }),
  saveTax: (ky, giaTri) => api.post('/reports/tax', { ky, giaTri }),
  occupancy: (thang) => api.get('/reports/occupancy', { params: { thang } }),
  dashboard: (ky, giaTri) => api.get('/dashboard', { params: giaTri ? { ky, giaTri } : { ky } }),
};

export default reportApi;
