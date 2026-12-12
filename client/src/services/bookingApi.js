import api from './api';

const bookingApi = {
  create: (body) => api.post('/bookings', body),
  mine: (tab) => api.get('/bookings/mine', { params: { tab } }),
  get: (maDP) => api.get(`/bookings/${maDP}`),
  // { trangThai?, q?, tuNgay?, denNgay?, maLoaiPhong?, nguonDat?, page?, pageSize? }
  list: (params) => api.get('/bookings', { params }),
  availabilityCheck: (maDP) => api.get(`/bookings/${maDP}/availability-check`),
  confirm: (maDP) => api.post(`/bookings/${maDP}/confirm`),
  reject: (maDP, lyDo) => api.post(`/bookings/${maDP}/reject`, { lyDo }),
  changeRoom: (maDP, maPhong) => api.put(`/bookings/${maDP}/room`, { maPhong }),
  updateNote: (maDP, ghiChuNoiBo) => api.put(`/bookings/${maDP}/note`, { ghiChuNoiBo }),
  cancelReasons: () => api.get('/bookings/cancel-reasons'),
  cancelPreview: (maDP) => api.get(`/bookings/${maDP}/cancel-preview`),
  cancel: (maDP, body) => api.post(`/bookings/${maDP}/cancel`, body),
};

export default bookingApi;
