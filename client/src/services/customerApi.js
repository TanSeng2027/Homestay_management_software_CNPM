import api from './api';

const customerApi = {
  list: (params) => api.get('/customers', { params }),
  get: (maKH) => api.get(`/customers/${maKH}`),
  update: (maKH, body) => api.put(`/customers/${maKH}`, body),
};

export default customerApi;
