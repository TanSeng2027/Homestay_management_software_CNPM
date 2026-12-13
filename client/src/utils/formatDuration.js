// Số phút → "45 phút", "2 giờ 5 phút" (dùng cho quá giờ trả phòng, thời gian dọn phòng)
export default function formatDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} giờ ${rest} phút` : `${h} giờ`;
}
