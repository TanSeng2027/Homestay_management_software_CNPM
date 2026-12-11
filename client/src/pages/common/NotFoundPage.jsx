// Người phụ trách: Lữ Chiến Tấn Sang
// MH45 – frame 1: 404 Không tìm thấy trang.

import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { getHomePath } from '../../constants/menu';

export default function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? getHomePath(user.maVT) : '/';

  return (
    <main className="system-page">
      <svg className="system-page__art" viewBox="0 0 200 120" role="img" aria-label="Ngôi nhà gỗ nhỏ giữa đồi thông">
        <path d="M0 110 Q50 70 100 95 T200 85 V120 H0 Z" fill="#F0FDFA" />
        <path d="M30 95 L42 60 L54 95 Z M150 92 L162 55 L174 92 Z" fill="#0F766E" />
        <rect x="80" y="68" width="40" height="30" fill="#D97706" rx="2" />
        <path d="M74 70 L100 50 L126 70 Z" fill="#92400E" />
        <rect x="95" y="80" width="10" height="18" fill="#FFFFFF" />
      </svg>
      <p className="system-page__code">404</p>
      <h1 className="system-page__title">Không tìm thấy trang</h1>
      <p className="system-page__desc">Đường dẫn có thể đã thay đổi hoặc trang không còn tồn tại.</p>
      <Link to={home} className="btn btn-primary">Về trang chủ</Link>
    </main>
  );
}
