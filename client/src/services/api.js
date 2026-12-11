// Người phụ trách: Lữ Chiến Tấn Sang
// Instance axios dùng chung: gắn token, chuẩn hóa lỗi, xử lý 401 (hết phiên).
//
// Mỗi module viết file <module>Api.js riêng và import instance này:
//   import api from './api';
//   export const bookingApi = { list: (params) => api.get('/bookings', { params }).then((r) => r.data) };
//
// Backend trả về:  thành công { data, meta?, message? }   lỗi { error: { code, message, details? } }
// Bắt lỗi trong trang:
//   try { ... } catch (err) { const e = getApiError(err); setFieldErrors(getFieldErrors(err)); toast(e.message); }

import axios from 'axios';

export const TOKEN_KEY = 'gocnho_token';
export const AUTH_EXPIRED_EVENT = 'gocnho:auth-expired';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/** Gốc server (không có /api) – ghép với đường dẫn ảnh: `${API_ORIGIN}/uploads/...` */
export const API_ORIGIN = BASE_URL.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response, config } = error;
    const body = response && response.data && response.data.error;

    error.apiError = {
      status: response ? response.status : 0,
      code: body ? body.code : response ? 'INTERNAL_ERROR' : 'NETWORK_ERROR',
      message: body
        ? body.message
        : response
          ? 'Có lỗi xảy ra, vui lòng thử lại'
          : 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại',
      details: body ? body.details : undefined,
    };

    // 401 khi đang có token => phiên hết hạn / bị khóa. Báo cho AuthContext hiện hộp thoại.
    if (response && response.status === 401 && getToken() && !(config && config.skipAuthExpired)) {
      clearToken();
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT, { detail: error.apiError }));
    }

    return Promise.reject(error);
  },
);

/** Lấy lỗi đã chuẩn hóa: { status, code, message, details } */
export function getApiError(error) {
  return (
    (error && error.apiError) || {
      status: 0,
      code: 'UNKNOWN',
      message: (error && error.message) || 'Có lỗi xảy ra',
    }
  );
}

/** Đổi details dạng [{ field, message }] thành { field: message } để hiện dưới từng ô nhập. */
export function getFieldErrors(error) {
  const { details } = getApiError(error);
  if (!Array.isArray(details)) return {};
  return details.reduce((acc, d) => (d.field && !acc[d.field] ? { ...acc, [d.field]: d.message } : acc), {});
}

/** Tải file (CSV, PDF) từ API có kèm token. */
export async function downloadFile(url, params, fallbackName = 'tai-xuong') {
  const res = await api.get(url, { params, responseType: 'blob' });
  const disposition = res.headers['content-disposition'] || '';
  const match = disposition.match(/filename="?([^"]+)"?/);
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = match ? match[1] : fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}

export default api;
