import api from './api';

const paymentApi = {
  depositInfo: (maDP) => api.get(`/payments/deposit/${maDP}`),
  // Nộp cọc: { loai: 'THU_COC', maDP, payments: [{ maPT, soTien }] }
  // Thanh toán hóa đơn: { loai: 'THANH_TOAN', maHD, payments, tienKhachDua?, choPhepThieu?, maPTHoan? }
  pay: (body) => api.post('/payments', body),
  list: (params) => api.get('/payments', { params }),
};

export default paymentApi;
