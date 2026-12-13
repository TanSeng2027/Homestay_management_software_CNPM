// Người phụ trách: Lữ Chiến Tấn Sang
// Định tuyến toàn app. MỖI NGƯỜI THÊM ROUTE TRANG CỦA MÌNH vào đúng khu vực đã chừa sẵn,
// đường dẫn lấy theo client/src/constants/menu.js. Không sửa route của người khác.
//
// Bọc quyền cho một trang: guard([CN.xxx, ACTION.XEM], <TrangCuaBan />)
// Trang được lazy-load nên mỗi trang là một file export default.

import { lazy, Suspense } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import CustomerLayout from '../layouts/CustomerLayout';
import StaffLayout from '../layouts/StaffLayout';
import useAuth from '../hooks/useAuth';
import { CN, ACTION } from '../constants/permissions';

// ===== Trang của Sang =====
const MH01LoginPage = lazy(() => import('../pages/common/MH01LoginPage'));
const MH02RegisterPage = lazy(() => import('../pages/common/MH02RegisterPage'));
const MH03ProfilePage = lazy(() => import('../pages/common/MH03ProfilePage'));
const MH32ForgotPasswordPage = lazy(() => import('../pages/common/MH32ForgotPasswordPage'));
const NotFoundPage = lazy(() => import('../pages/common/NotFoundPage'));
const ForbiddenPage = lazy(() => import('../pages/common/ForbiddenPage'));
const MH04UserPage = lazy(() => import('../pages/admin/MH04UserPage'));
const MH05PermissionPage = lazy(() => import('../pages/admin/MH05PermissionPage'));
const MH28HomestayModerationPage = lazy(() => import('../pages/admin/MH28HomestayModerationPage'));
const MH29ReviewModerationPage = lazy(() => import('../pages/admin/MH29ReviewModerationPage'));
const MH30ParamPage = lazy(() => import('../pages/admin/MH30ParamPage'));
const MH31AuditLogPage = lazy(() => import('../pages/admin/MH31AuditLogPage'));

// ===== Trang của Trọng (thêm lazy import ở đây) =====
const DevComponentsPage = lazy(() => import('../pages/common/DevComponentsPage'));
const MH06HomePage = lazy(() => import('../pages/customer/MH06HomePage'));
const MH33SearchResultPage = lazy(() => import('../pages/customer/MH33SearchResultPage'));
const MH07HomestayDetailPage = lazy(() => import('../pages/customer/MH07HomestayDetailPage'));
const MH27ReviewPage = lazy(() => import('../pages/customer/MH27ReviewPage'));
const MH35PolicyPage = lazy(() => import('../pages/common/MH35PolicyPage'));
const MH36NotificationPage = lazy(() => import('../pages/common/MH36NotificationPage'));

// ===== Trang của Tài (thêm lazy import ở đây) =====

// ===== Trang của Nhân (thêm lazy import ở đây) =====

// ===== Trang của Nam (thêm lazy import ở đây) =====

function guard(permission, element) {
  return <ProtectedRoute permission={permission}>{element}</ProtectedRoute>;
}

function PageLoading() {
  return (
    <div className="page-loading" role="status" aria-live="polite">
      Đang tải…
    </div>
  );
}

/** MH45 – frame 3: hộp thoại phiên đăng nhập hết hạn. */
function SessionExpiredDialog() {
  const { sessionExpired, dismissSessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  if (!sessionExpired) return null;

  const goLogin = () => {
    dismissSessionExpired();
    navigate('/login', { state: { from: location } });
  };

  return (
    <div className="modal-backdrop">
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="session-expired-title">
        <h2 id="session-expired-title" className="modal-title">Phiên đăng nhập đã hết hạn</h2>
        <p>Vui lòng đăng nhập lại để tiếp tục công việc.</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={goLogin}>
            Đăng nhập lại
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* ---------- Trang xác thực (bố cục riêng: ảnh trái, thẻ form phải) ---------- */}
        <Route path="/login" element={<MH01LoginPage />} />
        <Route path="/register" element={<MH02RegisterPage />} />
        <Route path="/forgot-password" element={<MH32ForgotPasswordPage />} />

        {/* Trọng: trang xem toàn bộ component dùng chung (chỉ dùng khi phát triển) */}
        <Route path="/dev/components" element={<DevComponentsPage />} />

        {/* ---------- Trang khách hàng (header + footer) ---------- */}
        <Route element={<CustomerLayout />}>
          {/* Trọng: "/" MH06, "/search" MH33, "/homestays/:id" MH07, "/policy" MH35, "/notifications" MH36 */}
          <Route path="/" element={<MH06HomePage />} />
          <Route path="/search" element={<MH33SearchResultPage />} />
          <Route path="/homestays/:id" element={<MH07HomestayDetailPage />} />
          <Route path="/policy" element={<MH35PolicyPage />} />
          <Route path="/notifications" element={<MH36NotificationPage kieu="khach" />} />
          {/* Tài: "/booking" MH08 */}

          {/* Cần đăng nhập */}
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<MH03ProfilePage />} />
            {/* Tài: "/my-bookings" MH10, "/my-bookings/:id" MH34 */}
            {/* Nhân: "/payment/:maDP" MH09 */}
            {/* Trọng: "/reviews/new/:maDP" MH27 */}
            <Route path="/reviews/new/:maDP" element={<MH27ReviewPage />} />
          </Route>
        </Route>

        {/* ---------- Trang nhân viên / quản lý (thanh bên 248 px) ---------- */}
        <Route element={<ProtectedRoute staffOnly />}>
          <Route element={<StaffLayout />}>
            {/* Sang – Tài khoản & phân quyền, Hệ thống */}
            <Route path="/admin/users" element={guard([CN.TAI_KHOAN, ACTION.XEM], <MH04UserPage />)} />
            <Route path="/admin/permissions" element={guard([CN.PHAN_QUYEN, ACTION.XEM], <MH05PermissionPage />)} />
            <Route path="/admin/params" element={guard([CN.THAM_SO, ACTION.XEM], <MH30ParamPage />)} />
            <Route path="/admin/audit-logs" element={guard([CN.NHAT_KY, ACTION.XEM], <MH31AuditLogPage />)} />
            {/* Sang – Đánh giá & kiểm duyệt */}
            <Route
              path="/admin/homestay-moderation"
              element={guard([CN.KIEM_DUYET_HOMESTAY, ACTION.XEM], <MH28HomestayModerationPage />)}
            />
            <Route path="/admin/reviews" element={guard([CN.QUAN_LY_DANH_GIA, ACTION.XEM], <MH29ReviewModerationPage />)} />

            {/* Trọng: (không có trang nhân viên riêng – làm component biểu đồ cho MH25, MH26, MH44) */}
            <Route path="/staff/notifications" element={<MH36NotificationPage kieu="nhanVien" />} />

            {/* Tài: "/manager/homestay" MH11, "/manager/rooms" MH12, "/manager/room-types" MH41,
                     "/reception/bookings" MH37, "/reception/bookings/confirm" MH13,
                     "/reception/walk-in" MH38, "/reception/customers" MH39 */}

            {/* Nhân: "/reception/room-board" MH15, "/reception/check-in" MH16, "/reception/checkout/*" MH17A–F,
                      "/service/records" MH18, "/housekeeping/cleaning" MH19, "/manager/services" MH40,
                      "/reception/invoices" MH24 */}

            {/* Nam: "/manager/staff" MH14, "/my-shift" MH42, "/housekeeping/supplies" MH20,
                     "/manager/supply-approval" MH43, "/handover" MH21, "/manager/approvals" MH22,
                     "/accountant/transactions" MH23, "/accountant/revenue" MH25,
                     "/manager/dashboard" MH26, "/manager/occupancy" MH44 */}
          </Route>
        </Route>

        {/* ---------- Trang hệ thống (MH45) ---------- */}
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <SessionExpiredDialog />
    </Suspense>
  );
}
