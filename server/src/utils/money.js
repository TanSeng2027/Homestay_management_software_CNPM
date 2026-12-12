// Tính tiền VND: luôn là số nguyên đồng, không dùng số thực trong phép cộng dồn.

function toMoney(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function sum(items, pick = (x) => x) {
  return items.reduce((total, item) => total + toMoney(pick(item)), 0);
}

function multiply(price, quantity) {
  return toMoney(price) * Math.round(Number(quantity) || 0);
}

/** pct phần trăm của amount, làm tròn tới đồng. percentOf(1.200.000, 50) = 600.000 */
function percentOf(amount, pct) {
  return Math.round((toMoney(amount) * Number(pct)) / 100);
}

/** 1180000 -> "1.180.000 đ"; -500000 -> "−500.000 đ" */
function formatVND(value) {
  const n = toMoney(value);
  const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '−' : ''}${digits} đ`;
}

module.exports = { toMoney, sum, multiply, percentOf, formatVND };
