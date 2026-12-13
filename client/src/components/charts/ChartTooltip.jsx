// Người phụ trách: Nguyễn Đức Trọng
// Component tooltip dùng chung để hiển thị nhãn và giá trị biểu đồ.

import './charts.css';

export default function ChartTooltip({
  visible = false,
  nhan = '',
  giaTri,
  formatValue = (value) => value,
  left = 0,
  top = 0,
  placement = 'top',
  khongCoDuLieu = false,
}) {
  if (!visible) {
    return null;
  }

  const giaTriHienThi = khongCoDuLieu
    ? 'Chưa có dữ liệu'
    : formatValue(giaTri);

  return (
    <div
      className={`chart-tooltip chart-tooltip-${placement}`}
      style={{
        left: `${left}px`,
        top: `${top}px`,
      }}
      role="tooltip"
    >
      <span className="chart-tooltip-label">{nhan}</span>

      <strong className="chart-tooltip-value">
        {giaTriHienThi}
      </strong>
    </div>
  );
}
