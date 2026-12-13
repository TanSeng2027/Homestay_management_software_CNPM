import api from './api';

const checkoutApi = {
  billPreview: (maHoSo, giamGia) => api.get(`/stays/${maHoSo}/bill-preview`, { params: giamGia ? { giamGia } : {} }),
  // { giamGia?, lyDoGiamGia?, ghiChu?, tenCongTy?, maSoThue?, diaChi? }
  createInvoice: (maHoSo, body) => api.post(`/stays/${maHoSo}/invoice`, body),
  checkout: (maHoSo) => api.post(`/stays/${maHoSo}/checkout`),
  summary: (maHoSo) => api.get(`/stays/${maHoSo}/checkout-summary`),
  updateNights: (maHoSo, body) => api.put(`/stays/${maHoSo}/nights`, body),
  lateCheckout: (maHoSo, body) => api.post(`/stays/${maHoSo}/late-checkout`, body),
  cancelCheckout: (maHoSo) => api.post(`/stays/${maHoSo}/cancel-checkout`),
};

export default checkoutApi;
