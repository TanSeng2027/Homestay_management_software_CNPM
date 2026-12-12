import api from './api';

const homestayApi = {
  listMine: () => api.get('/homestays/owner/me'),
  getForManage: (id) => api.get(`/homestays/${id}/manage`),
  create: (body) => api.post('/homestays', body),
  update: (id, body) => api.put(`/homestays/${id}`, body),
  uploadImages: (id, files) => {
    const form = new FormData();
    Array.from(files).forEach((file) => form.append('images', file));
    return api.post(`/homestays/${id}/images`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  submit: (id) => api.post(`/homestays/${id}/submit`),
};

export default homestayApi;
