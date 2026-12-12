// Xử lý ngày theo giờ Việt Nam (UTC+7). Ngày lưu trong CSDL dạng 'YYYY-MM-DD' (DATEONLY).
const TZ = 'Asia/Ho_Chi_Minh';
const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Ngày hôm nay (hoặc của mốc `at`) theo giờ Việt Nam, dạng 'YYYY-MM-DD'. */
function today(at = new Date()) {
  return dateFormatter.format(at);
}

function isDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function toUtcMs(dateStr) {
  return Date.parse(`${dateStr}T00:00:00Z`);
}

/** Số đêm giữa ngày nhận và ngày trả. 08/10 → 10/10 = 2. */
function nightsBetween(ngayNhan, ngayTra) {
  return Math.round((toUtcMs(ngayTra) - toUtcMs(ngayNhan)) / DAY_MS);
}

function addDays(dateStr, n) {
  return new Date(toUtcMs(dateStr) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Mốc thời gian của 'YYYY-MM-DD' lúc 'HH:mm' giờ Việt Nam. */
function atTime(dateStr, hhmm = '00:00') {
  return new Date(`${dateStr}T${hhmm}:00+07:00`);
}

module.exports = { TZ, today, isDateString, nightsBetween, addDays, atTime };
