// Người phụ trách: Nguyễn Đức Trọng
// Đường dẫn ảnh homestay. Server lưu '/uploads/homestay/HM000001-1.jpg'; client cần thêm địa chỉ server.
import { API_ORIGIN } from '../services/api';

const PLACEHOLDERS = 6;

/** '/uploads/a.jpg' -> 'http://localhost:5000/uploads/a.jpg'. URL đầy đủ giữ nguyên. */
export function imageUrl(path) {
  if (!path) return '';
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** Ảnh minh họa thay thế khi homestay chưa có ảnh thật – chọn theo mã để mỗi homestay một ảnh cố định. */
export function placeholderImage(key = '', index = 0) {
  const sum = [...String(key)].reduce((s, ch) => s + ch.charCodeAt(0), 0) + index;
  return `/images/homestay/placeholder-${(sum % PLACEHOLDERS) + 1}.svg`;
}
