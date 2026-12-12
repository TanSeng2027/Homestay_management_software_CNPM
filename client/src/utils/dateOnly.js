// Tiện ích cho ngày dạng 'YYYY-MM-DD' (không múi giờ), dùng ở các trang đặt phòng và lưu trú.
const DAY_MS = 86400000;
const toMs = (d) => Date.parse(`${d}T00:00:00Z`);

export function todayStr() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}

export function addDays(d, n) {
  return new Date(toMs(d) + n * DAY_MS).toISOString().slice(0, 10);
}

export function nightsBetween(from, to) {
  if (!from || !to) return 0;
  return Math.round((toMs(to) - toMs(from)) / DAY_MS);
}

/** '2026-10-08' -> '08/10' */
export function shortDate(d) {
  if (!d) return '';
  const [, m, day] = d.slice(0, 10).split('-');
  return `${day}/${m}`;
}

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export function weekday(d) {
  return WEEKDAYS[new Date(toMs(d)).getUTCDay()];
}
