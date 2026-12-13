// Người phụ trách: Nguyễn Đức Trọng
// Thanh tab có số đếm. items: [{ value, label, count? }]
//   <Tabs value={tab} onChange={setTab} items={[{ value: 'all', label: 'Tất cả', count: 48 }, …]} />
//   variant="segmented": nút chọn dạng viên (Ngày / Tháng / Năm)
export default function Tabs({ items = [], value, onChange, variant = 'line' }) {
  if (variant === 'segmented') {
    return (
      <div className="segmented" role="tablist">
        {items.map((it) => (
          <button key={it.value} type="button" role="tab" aria-selected={it.value === value} className={it.value === value ? 'active' : ''} onClick={() => onChange?.(it.value)}>
            {it.label}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="tabs" role="tablist">
      {items.map((it) => (
        <button key={it.value} type="button" role="tab" aria-selected={it.value === value} className={`tab${it.value === value ? ' active' : ''}`} onClick={() => onChange?.(it.value)}>
          {it.label}
          {it.count !== undefined && <span className="count">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}
