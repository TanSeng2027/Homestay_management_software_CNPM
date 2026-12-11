// Người phụ trách: Lữ Chiến Tấn Sang
// Chặn route theo đăng nhập / vai trò / quyền. Không đủ điều kiện:
//   - chưa đăng nhập -> /login (nhớ trang đang mở để quay lại sau khi đăng nhập)
//   - thiếu quyền    -> /403 (MH45)
//
// Dùng bọc một nhóm route:
//   <Route element={<ProtectedRoute staffOnly />}> ...các route con... </Route>
// hoặc bọc một trang:
//   <Route path="/admin/users" element={<ProtectedRoute permission={[CN.TAI_KHOAN, ACTION.XEM]}><MH04UserPage /></ProtectedRoute>} />

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

export default function ProtectedRoute({ permission, roles, staffOnly = false, children }) {
  const { loading, isAuthenticated, user, can } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="page-loading" role="status" aria-live="polite">
        Đang tải…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const forbidden =
    (roles && !roles.includes(user.maVT)) ||
    (staffOnly && !user.laNhanVien) ||
    (permission && !can(permission[0], permission[1] || 'xem'));

  if (forbidden) {
    return <Navigate to="/403" replace state={{ from: location }} />;
  }

  return children || <Outlet />;
}
