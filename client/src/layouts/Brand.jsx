// Người phụ trách: Nguyễn Đức Trọng
// Logo "Góc Nhỏ" dùng ở header trang khách, thanh bên trang nhân viên và footer.
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand" aria-label="Góc Nhỏ – về trang chủ">
      <span className="brand__mark" aria-hidden="true">
        <Home size={18} />
      </span>
      Góc Nhỏ
    </Link>
  );
}
