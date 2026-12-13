import api from './api';

const housekeepingApi = {
  tasks: () => api.get('/housekeeping/tasks'),
  start: (maPhong) => api.post(`/housekeeping/${maPhong}/start`),
  // body: { ketQua, checklist, moTaHuHong?, phiDenBu?, minibar? }, files: ảnh hư hỏng
  finish: (maPhong, body, files = []) => {
    const form = new FormData();
    Object.entries(body).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      form.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
    });
    Array.from(files).forEach((file) => form.append('hinhAnh', file));
    return api.post(`/housekeeping/${maPhong}/finish`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  requestInspection: (maHoSo) => api.post(`/stays/${maHoSo}/inspection-request`),
};

export default housekeepingApi;
