// Người phụ trách: Nguyễn Đức Trọng
// Đường dẫn phân cấp phía trên tiêu đề trang.
//   <Breadcrumb items={[{ label: 'Vận hành lưu trú', to: '/reception/room-board' }, { label: 'Trả phòng' }]} />
import { Link } from 'react-router-dom';

export default function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Đường dẫn">
      <ol className="breadcrumb">
        {items.map((it, i) => (
          <li key={`${it.label}-${i}`}>{it.to && i < items.length - 1 ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}
