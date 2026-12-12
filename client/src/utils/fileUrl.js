// Ảnh tải lên được server phục vụ tại /uploads/... (cùng máy chủ với API).
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const ORIGIN = API_URL.replace(/\/api\/?$/, '');

export default function fileUrl(path) {
  if (!path) return '';
  return /^https?:\/\//.test(path) ? path : `${ORIGIN}${path}`;
}
