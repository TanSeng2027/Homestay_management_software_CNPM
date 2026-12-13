// Người phụ trách: Nguyễn Đức Trọng
// Dòng thời gian. items: [{ time, title, description? }]
//   <Timeline items={[{ time: '11:02', title: 'Lễ tân gửi yêu cầu' }, { time: '11:05', title: 'Lê Văn C nhận việc' }]} />
export default function Timeline({ items = [] }) {
  if (!items.length) return <p className="text-muted">Chưa có mốc nào.</p>;
  return (
    <ol className="timeline">
      {items.map((item, i) => (
        <li key={`${item.time}-${i}`} className="timeline__item">
          <span className="timeline__time">{item.time}</span>
          <span className="timeline__dot" aria-hidden="true" />
          <div>
            <p className="timeline__title">{item.title}</p>
            {item.description && <p className="timeline__desc">{item.description}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
