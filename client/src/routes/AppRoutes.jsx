// Người phụ trách: Lữ Chiến Tấn Sang
// Định tuyến toàn app. MỖI NGƯỜI THÊM ROUTE TRANG CỦA MÌNH vào đúng khu vực đã chừa sẵn,
// đường dẫn trang nghiệp vụ lấy từ client/src/constants/paths.js (PATHS) – menu.js dùng chung.
// Không sửa route của người khác.
//
// Bọc quyền cho một trang: guard([CN.xxx, ACTION.XEM], <TrangCuaBan />)
// Trang được lazy-load nên mỗi trang là một file export default.

import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import ErrorBoundary from '../components/ErrorBoundary';
import CustomerLayout from '../layouts/CustomerLayout';
import StaffLayout from '../layouts/StaffLayout';
import useAuth from '../hooks/useAuth';
import { CN, ACTION, ROLE } from '../constants/permissions';
import { getHomePath } from '../constants/menu';
import { PATHS } from '../constants/paths';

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
const MH08BookingPage = lazy(() => import('../pages/customer/MH08BookingPage'));
const MH10MyBookingsPage = lazy(() => import('../pages/customer/MH10MyBookingsPage'));
const MH34BookingDetailPage = lazy(() => import('../pages/customer/MH34BookingDetailPage'));
const MH11HomestayInfoPage = lazy(() => import('../pages/manager/MH11HomestayInfoPage'));
const MH12RoomPage = lazy(() => import('../pages/manager/MH12RoomPage'));
const MH41RoomTypePage = lazy(() => import('../pages/manager/MH41RoomTypePage'));
const MH13ConfirmBookingPage = lazy(() => import('../pages/reception/MH13ConfirmBookingPage'));
const MH37BookingListPage = lazy(() => import('../pages/reception/MH37BookingListPage'));
const MH38WalkInBookingPage = lazy(() => import('../pages/reception/MH38WalkInBookingPage'));
const MH39CustomerPage = lazy(() => import('../pages/reception/MH39CustomerPage'));

// ===== Trang của Nhân (thêm lazy import ở đây) =====
const MH09PaymentPage = lazy(() => import('../pages/customer/MH09PaymentPage'));
const MH15RoomBoardPage = lazy(() => import('../pages/reception/MH15RoomBoardPage'));
const MH16CheckInPage = lazy(() => import('../pages/reception/MH16CheckInPage'));
const MH17ACheckoutListPage = lazy(() => import('../pages/reception/checkout/MH17ACheckoutListPage'));
const MH17BStayInspectionPage = lazy(() => import('../pages/reception/checkout/MH17BStayInspectionPage'));
const MH17CBillPage = lazy(() => import('../pages/reception/checkout/MH17CBillPage'));
const MH17DPaymentPage = lazy(() => import('../pages/reception/checkout/MH17DPaymentPage'));
const MH17EDonePage = lazy(() => import('../pages/reception/checkout/MH17EDonePage'));
const MH24InvoicePage = lazy(() => import('../pages/reception/MH24InvoicePage'));
const MH18ServiceRecordPage = lazy(() => import('../pages/service/MH18ServiceRecordPage'));
const MH40ServiceCatalogPage = lazy(() => import('../pages/manager/MH40ServiceCatalogPage'));
const MH19CleaningPage = lazy(() => import('../pages/housekeeping/MH19CleaningPage'));

// ===== Trang của Nam (thêm lazy import ở đây) =====
const MH14StaffShiftPage = lazy(() => import('../pages/manager/MH14StaffShiftPage'));
const MH42MyShiftPage = lazy(() => import('../pages/common/MH42MyShiftPage'));
const MH20SupplyPage = lazy(() => import('../pages/housekeeping/MH20SupplyPage'));
const MH43SupplyApprovalPage = lazy(() => import('../pages/manager/MH43SupplyApprovalPage'));
const MH22ApprovalPage = lazy(() => import('../pages/manager/MH22ApprovalPage'));
const MH23TransactionPage = lazy(() => import('../pages/accountant/MH23TransactionPage'));
const MH25RevenueReportPage = lazy(() => import('../pages/accountant/MH25RevenueReportPage'));
const MH26DashboardPage = lazy(() => import('../pages/manager/MH26DashboardPage'));
const MH44OccupancyReportPage = lazy(() => import('../pages/manager/MH44OccupancyReportPage'));
const MH21HandoverPage = lazy(() => import('../pages/common/MH21HandoverPage'));

function guard(permission, element) {
  return <ProtectedRoute permission={permission}>{element}</ProtectedRoute>;
}

/** Đường dẫn cũ /danh-gia/:maDP (MH34 của Tài trỏ tới) -> trang đánh giá MH27 của Trọng. */
// "/" là trang chủ của khách. Nhân viên, quản trị viên đang đăng nhập mở "/" thì về thẳng trang làm việc.
function HomeRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user && user.maVT && user.maVT !== ROLE.KHACH_HANG) return <Navigate to={getHomePath(user.maVT)} replace />;
  return <MH06HomePage />;
}

function ReviewRedirect() {
  const { maDP } = useParams();
  return <Navigate to={`/reviews/new/${encodeURIComponent(maDP)}`} replace />;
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

// Trang thử component chỉ mở khi đặt VITE_SHOW_DEV_PAGES=true trong client/.env (mặc định ẩn, kể cả khi demo)
const SHOW_DEV_PAGES = import.meta.env.VITE_SHOW_DEV_PAGES === 'true';

export default function AppRoutes() {
  const { pathname } = useLocation();
  return (
    // key theo đường dẫn: lỗi ở một trang không chặn các trang khác khi chuyển menu
    <ErrorBoundary key={pathname}>
    <Suspense fallback={<PageLoading />}>
      <Routes>
        {/* ---------- Trang xác thực (bố cục riêng: ảnh trái, thẻ form phải) ---------- */}
        <Route path="/login" element={<MH01LoginPage />} />
        <Route path="/register" element={<MH02RegisterPage />} />
        <Route path="/forgot-password" element={<MH32ForgotPasswordPage />} />

        {/* Trọng: trang xem toàn bộ component dùng chung (chỉ dùng khi phát triển) */}
        {SHOW_DEV_PAGES && <Route path="/dev/components" element={<DevComponentsPage />} />}

        {/* ---------- Trang khách hàng (header + footer) ---------- */}
        <Route element={<CustomerLayout />}>
          {/* Trọng: "/" MH06, "/search" MH33, "/homestays/:id" MH07, "/policy" MH35, "/notifications" MH36 */}
          <Route path="/" element={<HomeRoute />} />
          <Route path="/search" element={<MH33SearchResultPage />} />
          <Route path="/homestays/:id" element={<MH07HomestayDetailPage />} />
          <Route path="/policy" element={<MH35PolicyPage />} />

          {/* Cần đăng nhập */}
          <Route element={<ProtectedRoute />}>
            <Route path="/notifications" element={<MH36NotificationPage kieu="khach" />} />
            <Route path="/profile" element={<MH03ProfilePage />} />
            {/* Tài: MH08 đặt phòng, MH10 đơn của tôi, MH34 chi tiết đơn */}
            <Route path={PATHS.BOOKING} element={<MH08BookingPage />} />
            <Route path={PATHS.MY_BOOKINGS} element={<MH10MyBookingsPage />} />
            <Route path={PATHS.MY_BOOKING_DETAIL} element={<MH34BookingDetailPage />} />
            <Route path="/my-bookings" element={<Navigate to={PATHS.MY_BOOKINGS} replace />} />
            {/* Nhân: MH09 thanh toán cọc */}
            <Route path={PATHS.PAYMENT} element={<MH09PaymentPage />} />
            {/* Trọng: "/reviews/new/:maDP" MH27 */}
            <Route path="/reviews/new/:maDP" element={<MH27ReviewPage />} />
            <Route path="/danh-gia/:maDP" element={<ReviewRedirect />} />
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

            {/* Tài – homestay, phòng, đặt phòng, khách hàng */}
            <Route path={PATHS.HOMESTAY_INFO} element={guard([CN.HOMESTAY, ACTION.XEM], <MH11HomestayInfoPage />)} />
            <Route path={PATHS.ROOMS} element={guard([CN.PHONG, ACTION.XEM], <MH12RoomPage />)} />
            <Route path={PATHS.ROOM_TYPES} element={guard([CN.PHONG, ACTION.XEM], <MH41RoomTypePage />)} />
            <Route path={PATHS.BOOKING_LIST} element={guard([CN.DAT_PHONG, ACTION.XEM], <MH37BookingListPage />)} />
            <Route path={PATHS.CONFIRM_BOOKING} element={guard([CN.DAT_PHONG, ACTION.DUYET], <MH13ConfirmBookingPage />)} />
            <Route
              path={PATHS.WALK_IN_BOOKING}
              element={guard([CN.DAT_PHONG_TRUC_TUYEN, ACTION.THEM], <MH38WalkInBookingPage />)}
            />
            <Route path={PATHS.CUSTOMERS} element={guard([CN.KHACH_HANG, ACTION.XEM], <MH39CustomerPage />)} />

            {/* Nhân – lưu trú, trả phòng, dịch vụ, buồng phòng, hóa đơn */}
            <Route path={PATHS.ROOM_BOARD} element={guard([CN.LUU_TRU, ACTION.XEM], <MH15RoomBoardPage />)} />
            <Route path={PATHS.CHECK_IN} element={guard([CN.LUU_TRU, ACTION.THEM], <MH16CheckInPage />)} />
            <Route path={PATHS.CHECK_OUT_LIST} element={guard([CN.LUU_TRU, ACTION.XEM], <MH17ACheckoutListPage />)} />
            {/* Các bước làm thủ tục trả phòng là thao tác (lập hóa đơn, thu tiền) nên cần quyền sửa lưu trú */}
            <Route path={PATHS.CHECK_OUT_STAY} element={guard([CN.LUU_TRU, ACTION.SUA], <MH17BStayInspectionPage />)} />
            <Route path={PATHS.CHECK_OUT_BILL} element={guard([CN.LUU_TRU, ACTION.SUA], <MH17CBillPage />)} />
            <Route path={PATHS.CHECK_OUT_PAY} element={guard([CN.LUU_TRU, ACTION.SUA], <MH17DPaymentPage />)} />
            <Route path={PATHS.CHECK_OUT_DONE} element={guard([CN.LUU_TRU, ACTION.XEM], <MH17EDonePage />)} />
            <Route path={PATHS.INVOICES} element={guard([CN.THANH_TOAN, ACTION.XEM], <MH24InvoicePage />)} />
            <Route
              path={PATHS.SERVICE_RECORD}
              element={guard([CN.GHI_NHAN_DICH_VU, ACTION.XEM], <MH18ServiceRecordPage />)}
            />
            <Route path={PATHS.SERVICE_CATALOG} element={guard([CN.DICH_VU, ACTION.XEM], <MH40ServiceCatalogPage />)} />
            <Route path={PATHS.CLEANING} element={guard([CN.BUONG_PHONG, ACTION.XEM], <MH19CleaningPage />)} />

            {/* Nam – nhân sự, ca, vật tư, giao ca, phê duyệt, tài chính, báo cáo */}
            <Route path={PATHS.STAFF_SHIFTS} element={guard([CN.NHAN_SU, ACTION.XEM], <MH14StaffShiftPage />)} />
            <Route path={PATHS.MY_SHIFTS} element={guard([CN.CHAM_CONG, ACTION.XEM], <MH42MyShiftPage />)} />
            <Route path={PATHS.SUPPLIES} element={guard([CN.VAT_TU, ACTION.XEM], <MH20SupplyPage />)} />
            <Route path={PATHS.SUPPLY_APPROVAL} element={guard([CN.VAT_TU, ACTION.DUYET], <MH43SupplyApprovalPage />)} />
            <Route path={PATHS.HANDOVER} element={guard([CN.GIAO_CA, ACTION.XEM], <MH21HandoverPage />)} />
            <Route path={PATHS.APPROVALS} element={guard([CN.PHE_DUYET, ACTION.XEM], <MH22ApprovalPage />)} />
            <Route path={PATHS.TRANSACTIONS} element={guard([CN.GIAO_DICH, ACTION.XEM], <MH23TransactionPage />)} />
            <Route path={PATHS.REVENUE_REPORT} element={guard([CN.BAO_CAO, ACTION.XEM], <MH25RevenueReportPage />)} />
            <Route path={PATHS.DASHBOARD} element={guard([CN.BAO_CAO, ACTION.XEM], <MH26DashboardPage />)} />
            <Route
              path={PATHS.OCCUPANCY_REPORT}
              element={guard([CN.BAO_CAO, ACTION.XEM], <MH44OccupancyReportPage />)}
            />
          </Route>
        </Route>

        {/* ---------- Trang hệ thống (MH45) ---------- */}
        <Route path="/403" element={<ForbiddenPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <SessionExpiredDialog />
    </Suspense>
    </ErrorBoundary>
  );
}
