// Người phụ trách: Nguyễn Đức Trọng
// Định dạng tiền theo design system: 1200000 -> "1.200.000 đ".
// Dùng: import formatMoney from '../../utils/formatMoney';  formatMoney(soTien)

const numberFormat = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/**
 * @param {number|string|null|undefined} value Số tiền (đồng)
 * @param {boolean} [withUnit=true] Có kèm chữ "đ" hay không
 * @returns {string} "1.200.000 đ"; giá trị rỗng/không hợp lệ trả "—"
 */
export default function formatMoney(value, withUnit = true) {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  const text = numberFormat.format(Math.round(n));
  return withUnit ? `${text} đ` : text;
}

/** Rút gọn cho trục biểu đồ: 1500000 -> "1,5 tr", 25000000000 -> "25 tỷ". */
export function formatMoneyShort(value) {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  const short = (x) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(x);
  if (abs >= 1e9) return `${short(n / 1e9)} tỷ`;
  if (abs >= 1e6) return `${short(n / 1e6)} tr`;
  if (abs >= 1e3) return `${short(n / 1e3)} k`;
  return short(n);
}

export { formatMoney };
