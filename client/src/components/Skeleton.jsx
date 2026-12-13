// Người phụ trách: Nguyễn Đức Trọng
// Khung xám nhấp nháy hiện trong lúc đang tải dữ liệu.  <Skeleton rows={6} />
export default function Skeleton({ rows = 3, height = 14 }) {
  return (
    <div className="skeleton" role="status" aria-label="Đang tải">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="skeleton__line" style={{ height }} />
      ))}
    </div>
  );
}
