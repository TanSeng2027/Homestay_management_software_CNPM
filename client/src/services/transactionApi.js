import api from './api';

const transactionApi = {
  // { tuNgay?, denNgay?, loai?, maPT?, trangThaiDoiSoat?, q?, page?, pageSize? }
  list: (params) => api.get('/transactions', { params }),
  reconcile: (maGDs, trangThai, ghiChu) => api.post('/transactions/reconcile', { maGDs, trangThai, ghiChu }),
  refunds: (trangThaiXuLy) => api.get('/refunds', { params: { trangThaiXuLy } }),
  refund: (body) => api.post('/refunds', body),
};

export default transactionApi;
