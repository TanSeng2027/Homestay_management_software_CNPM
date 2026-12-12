// Giờ và ngày-giờ theo giờ Việt Nam: "11:05", "11:05 08/10/2026"
const timeFmt = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hour12: false });
const dateFmt = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric' });

export function formatTime(value) {
  return value ? timeFmt.format(new Date(value)) : '';
}

export default function formatDateTime(value) {
  return value ? `${formatTime(value)} ${dateFmt.format(new Date(value))}` : '';
}
