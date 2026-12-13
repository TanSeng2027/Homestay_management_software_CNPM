// Người phụ trách: Nguyễn Đức Trọng
// Thẻ số liệu: luôn có con số, đơn vị và dòng so sánh nhỏ.
//   <StatCard label="Phòng trống" value="6/15" unit="phòng" compare="▲ 2 so với hôm qua" />
//   tone: "default" | "success" | "warning" | "danger" | "info"  (màu viền trái)
export default function StatCard({ label, value, unit, compare, tone = 'default', icon: Icon }) {
  const text = typeof compare === 'string' ? compare : '';
  const trend = text.startsWith('▲') ? ' up' : text.startsWith('▼') ? ' down' : '';
  return (
    <div className={`card stat-card stat-card--${tone}`}>
      <div className="row-between">
        <span className="stat-card__label">{label}</span>
        {Icon && <Icon size={18} aria-hidden="true" color="var(--color-text-secondary)" />}
      </div>
      <div className="stat-card__value">
        {value ?? '—'}
        {unit && <span className="stat-card__unit">{unit}</span>}
      </div>
      {compare && <span className={`stat-card__compare${trend}`}>{compare}</span>}
    </div>
  );
}
