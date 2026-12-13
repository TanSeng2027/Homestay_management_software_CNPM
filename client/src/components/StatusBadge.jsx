// Người phụ trách: Nguyễn Đức Trọng
// Nhãn trạng thái có chữ và màu theo design system. Bảng nhãn nằm ở constants/status.js.
//   <StatusBadge type="booking" status="CHO_XAC_NHAN" />   -> Chờ xác nhận (vàng)
//   <StatusBadge color="red" label="Quá giờ 45 phút" />    -> nhãn tự đặt
import { getStatus } from '../constants/status';

export default function StatusBadge({ type, status, label, color }) {
  const s = label ? { label, color: color || 'gray' } : getStatus(type, status);
  return <span className={`badge badge-${color || s.color}`}>{s.label}</span>;
}
