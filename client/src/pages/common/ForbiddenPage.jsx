// Người phụ trách: Lữ Chiến Tấn Sang
// MH45 – frame 2: 403 Không có quyền truy cập.

import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { getHomePath } from '../../constants/menu';

export default function ForbiddenPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const home = user ? getHomePath(user.maVT) : '/';

  return (
    <main className="system-page">
      <svg className="system-page__art" viewBox="0 0 200 120" role="img" aria-label="Cánh cửa gỗ đang khóa">
        <path d="M0 110 Q60 80 100 98 T200 90 V120 H0 Z" fill="#F0FDFA" />
        <rect x="75" y="35" width="50" height="70" rx="4" fill="#D97706" />
        <rect x="92" y="62" width="16" height="14" rx="2" fill="#0F172A" />
        <path d="M95 62 V56 A5 5 0 0 1 105 56 V62" stroke="#0F172A" strokeWidth="3" fill="none" />
      </svg>
      <p className="system-page__code">403</p>
      <h1 className="system-page__title">Bạn không có quyền truy cập chức năng này</h1>
      {user && (
        <p className="system-page__desc">
          Vai trò hiện tại: {user.tenVT}. Liên hệ Quản trị viên nếu cần cấp quyền.
        </p>
      )}
      <div className="system-page__actions">
        <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
          Quay lại
        </button>
        <Link to={home} className="btn btn-primary">Về trang chủ</Link>
      </div>
    </main>
  );
}
