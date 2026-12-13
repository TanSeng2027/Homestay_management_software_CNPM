import api from './api';

const serviceApi = {
  // { nhomDV?, dangCungCap?, q? }
  list: (params) => api.get('/services', { params }),
  create: (body) => api.post('/services', body),
  update: (id, body) => api.put(`/services/${id}`, body),
  uploadImage: (id, file) => {
    const form = new FormData();
    form.append('hinhAnh', file);
    return api.post(`/services/${id}/image`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

export default serviceApi;
