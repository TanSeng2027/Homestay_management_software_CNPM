import api from './api';

const roomApi = {
  listTypes: (params) => api.get('/room-types', { params }),
  createType: (body) => api.post('/room-types', body),
  updateType: (id, body) => api.put(`/room-types/${id}`, body),
  deleteType: (id) => api.delete(`/room-types/${id}`),

  list: (params) => api.get('/rooms', { params }),
  get: (id) => api.get(`/rooms/${id}`),
  create: (body) => api.post('/rooms', body),
  update: (id, body) => api.put(`/rooms/${id}`, body),
  changeStatus: (id, trangThai) => api.patch(`/rooms/${id}/status`, { trangThai }),

  // { ngayNhan, ngayTra, soKhach?, maHomestay?, maLoaiPhong? }
  availability: (params) => api.get('/rooms/availability', { params }),
  calendar: (params) => api.get('/rooms/calendar', { params }),
};

export default roomApi;
