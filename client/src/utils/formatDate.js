// Người phụ trách: Nguyễn Đức Trọng
// Định dạng ngày theo design system: "2026-10-08" -> "08/10/2026".
// Dùng: import formatDate from '../../utils/formatDate';  formatDate(ngay)
// Ngày giờ đầy đủ và giờ "11:05" xem utils/formatDateTime.js (Tài).

/** Chuyển chuỗi/Date thành Date. Chuỗi "YYYY-MM-DD" được hiểu theo giờ địa phương (không lệch ngày). */
export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const pad = (n) => String(n).padStart(2, '0');

/**
 * @param {string|Date|null|undefined} value
 * @returns {string} "08/10/2026"; giá trị rỗng/không hợp lệ trả "—"
 */
export default function formatDate(value) {
  const d = toDate(value);
  if (!d) return '—';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** "08/10" – dùng trong bảng, lịch khi đã rõ năm. */
export function formatShortDate(value) {
  const d = toDate(value);
  return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}` : '—';
}

/** "08/10/2026 – 10/10/2026" */
export function formatDateRange(from, to) {
  return `${formatDate(from)} – ${formatDate(to)}`;
}

export { formatDate };
