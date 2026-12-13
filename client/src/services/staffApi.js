import api from './api';

const staffApi = {
  list: (params) => api.get('/staff', { params }),
  create: (body) => api.post('/staff', body),
  update: (maNV, body) => api.put(`/staff/${maNV}`, body),
  shifts: () => api.get('/shifts'),
  schedule: (tuNgay) => api.get('/shift-assignments', { params: tuNgay ? { tuNgay } : {} }),
  assign: (body) => api.post('/shift-assignments', body),
  unassign: (maPC) => api.delete(`/shift-assignments/${maPC}`),
  copyWeek: (tuNgay) => api.post('/shift-assignments/copy-week', { tuNgay }),
  checkIn: () => api.post('/attendance/check-in'),
  checkOut: () => api.post('/attendance/check-out'),
  mine: (thang) => api.get('/attendance/me', { params: thang ? { thang } : {} }),
  report: (params) => api.get('/attendance', { params }),
  shiftChange: (body) => api.post('/attendance/shift-change', body),
};

export default staffApi;
