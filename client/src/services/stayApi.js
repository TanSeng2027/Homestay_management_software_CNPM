import api from './api';

const stayApi = {
  today: (ngay) => api.get('/stays/today', { params: ngay ? { ngay } : {} }),
  active: (q) => api.get('/stays/active', { params: q ? { q } : {} }),
  roomSuggestions: (maDP) => api.get('/stays/room-suggestions', { params: { maDP } }),
  // { maDP, cccd, daDoiChieu, daNhanCoc, maPhong?, thuCoc?: { soTien, maPT } }
  checkIn: (body) => api.post('/stays', body),
  get: (maHoSo) => api.get(`/stays/${maHoSo}`),
  recordServices: (maHoSo, body) => api.post(`/stays/${maHoSo}/services`, body),
  usages: (params) => api.get('/stays/service-usages', { params }),
  updateUsage: (maSD, body) => api.put(`/stays/service-usages/${maSD}`, body),
  cancelUsage: (maSD) => api.delete(`/stays/service-usages/${maSD}`),
};

export default stayApi;
