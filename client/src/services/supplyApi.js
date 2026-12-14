import api from './api';

const supplyApi = {
  types: () => api.get('/supply-types'),
  list: (params) => api.get('/supplies', { params }),
  create: (body) => api.post('/supplies', body),
  update: (maVT, body) => api.put(`/supplies/${maVT}`, body),
  topExports: (thang) => api.get('/supplies/top-exports', { params: thang ? { thang } : {} }),
  movements: (params) => api.get('/supply-transactions', { params }),
  // { nhaCungCap?, items: [{ maVT, soLuong, donGia }], ghiChu? }
  importStock: (body) => api.post('/supply-transactions/import', body),
  // { maPhong, items: [{ maVT, soLuong }], ghiChu? }
  exportStock: (body) => api.post('/supply-transactions/export', body),
  requests: (params) => api.get('/supply-requests', { params }),
  createRequest: (body) => api.post('/supply-requests', body),
  approveRequest: (maYC, yKien, nhaCungCap) => api.post(`/supply-requests/${maYC}/approve`, { yKien, nhaCungCap }),
  rejectRequest: (maYC, yKien) => api.post(`/supply-requests/${maYC}/reject`, { yKien }),
};

export default supplyApi;
