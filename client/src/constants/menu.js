// Người phụ trách: Lữ Chiến Tấn Sang
// Menu thanh bên trang nhân viên (6 nhóm) và menu header trang khách.
// StaffLayout (Trọng) gọi buildStaffMenu(can, user) để chỉ hiện mục người dùng có quyền xem.
//
// Thêm màn hình mới: thêm đường dẫn vào constants/paths.js (PATHS), thêm 1 dòng vào đúng nhóm
// { label, path: PATHS.xxx, icon, permission: [CN.xxx, ACTION.XEM] } và thêm Route trong routes/AppRoutes.jsx. `icon` là tên icon, layout tự đổi sang component.

import { CN, ACTION, ROLE } from './permissions';
import { PATHS } from './paths';

export const STAFF_MENU = [
  {
    key: 'tai-khoan',
    label: 'Tài khoản & phân quyền',
    icon: 'shield',
    items: [
      { label: 'Tài khoản', path: '/admin/users', icon: 'users', permission: [CN.TAI_KHOAN, ACTION.XEM] },
      { label: 'Phân quyền', path: '/admin/permissions', icon: 'key', permission: [CN.PHAN_QUYEN, ACTION.XEM] },
      { label: 'Cấu hình tham số', path: '/admin/params', icon: 'sliders', permission: [CN.THAM_SO, ACTION.XEM] },
      { label: 'Nhật ký hệ thống', path: '/admin/audit-logs', icon: 'history', permission: [CN.NHAT_KY, ACTION.XEM] },
    ],
  },
  {
    key: 'dat-phong',
    label: 'Đặt phòng & thanh toán',
    icon: 'calendar',
    items: [
      { label: 'Danh sách đơn', path: PATHS.BOOKING_LIST, icon: 'list', permission: [CN.DAT_PHONG, ACTION.XEM] },
      { label: 'Xác nhận đặt phòng', path: PATHS.CONFIRM_BOOKING, icon: 'check-circle', permission: [CN.DAT_PHONG, ACTION.DUYET] },
      { label: 'Đặt phòng tại quầy', path: PATHS.WALK_IN_BOOKING, icon: 'plus-circle', permission: [CN.DAT_PHONG_TRUC_TUYEN, ACTION.THEM] },
      { label: 'Khách hàng', path: PATHS.CUSTOMERS, icon: 'user', permission: [CN.KHACH_HANG, ACTION.XEM] },
      { label: 'Hóa đơn', path: PATHS.INVOICES, icon: 'receipt', permission: [CN.THANH_TOAN, ACTION.XEM] },
    ],
  },
  {
    key: 'homestay',
    label: 'Homestay, phòng & nhân sự',
    icon: 'home',
    items: [
      { label: 'Thông tin homestay', path: PATHS.HOMESTAY_INFO, icon: 'home', permission: [CN.HOMESTAY, ACTION.XEM] },
      { label: 'Phòng & lịch phòng', path: PATHS.ROOMS, icon: 'door', permission: [CN.PHONG, ACTION.XEM] },
      { label: 'Loại phòng', path: PATHS.ROOM_TYPES, icon: 'layers', permission: [CN.PHONG, ACTION.XEM] },
      { label: 'Dịch vụ', path: PATHS.SERVICE_CATALOG, icon: 'coffee', permission: [CN.DICH_VU, ACTION.XEM] },
      { label: 'Nhân viên & phân ca', path: PATHS.STAFF_SHIFTS, icon: 'id-card', permission: [CN.NHAN_SU, ACTION.XEM] },
    ],
  },
  {
    key: 'van-hanh',
    label: 'Vận hành lưu trú',
    icon: 'bed',
    items: [
      { label: 'Sơ đồ phòng hôm nay', path: PATHS.ROOM_BOARD, icon: 'grid', permission: [CN.LUU_TRU, ACTION.XEM] },
      { label: 'Nhận phòng', path: PATHS.CHECK_IN, icon: 'log-in', permission: [CN.LUU_TRU, ACTION.THEM] },
      { label: 'Trả phòng', path: PATHS.CHECK_OUT_LIST, icon: 'log-out', permission: [CN.LUU_TRU, ACTION.XEM] },
      { label: 'Ghi nhận dịch vụ', path: PATHS.SERVICE_RECORD, icon: 'clipboard', permission: [CN.GHI_NHAN_DICH_VU, ACTION.XEM] },
      { label: 'Phòng cần dọn', path: PATHS.CLEANING, icon: 'broom', permission: [CN.BUONG_PHONG, ACTION.XEM] },
      { label: 'Vật tư & đồ vải', path: PATHS.SUPPLIES, icon: 'package', permission: [CN.VAT_TU, ACTION.XEM] },
      { label: 'Kho vật tư', path: PATHS.SUPPLY_APPROVAL, icon: 'archive', permission: [CN.VAT_TU, ACTION.DUYET] },
      { label: 'Giao nhận ca', path: PATHS.HANDOVER, icon: 'repeat', permission: [CN.GIAO_CA, ACTION.XEM] },
      { label: 'Lịch ca của tôi', path: PATHS.MY_SHIFTS, icon: 'clock', permission: [CN.CHAM_CONG, ACTION.XEM] },
    ],
  },
  {
    key: 'tai-chinh',
    label: 'Tài chính & báo cáo',
    icon: 'chart',
    items: [
      { label: 'Tổng quan', path: PATHS.DASHBOARD, icon: 'dashboard', permission: [CN.BAO_CAO, ACTION.XEM] },
      { label: 'Phê duyệt', path: PATHS.APPROVALS, icon: 'check-square', permission: [CN.PHE_DUYET, ACTION.XEM] },
      { label: 'Giao dịch & đối soát', path: PATHS.TRANSACTIONS, icon: 'credit-card', permission: [CN.GIAO_DICH, ACTION.XEM] },
      { label: 'Doanh thu & thuế', path: PATHS.REVENUE_REPORT, icon: 'bar-chart', permission: [CN.BAO_CAO, ACTION.XEM] },
      { label: 'Công suất & dịch vụ', path: PATHS.OCCUPANCY_REPORT, icon: 'pie-chart', permission: [CN.BAO_CAO, ACTION.XEM] },
    ],
  },
  {
    key: 'kiem-duyet',
    label: 'Đánh giá & kiểm duyệt',
    icon: 'star',
    items: [
      { label: 'Kiểm duyệt homestay', path: '/admin/homestay-moderation', icon: 'badge-check', permission: [CN.KIEM_DUYET_HOMESTAY, ACTION.XEM] },
      { label: 'Quản lý đánh giá', path: '/admin/reviews', icon: 'message', permission: [CN.QUAN_LY_DANH_GIA, ACTION.XEM] },
    ],
  },
];

/**
 * Lọc menu theo quyền người dùng.
 * @param {(maCN: string, hanhDong: string) => boolean} can  lấy từ useAuth()
 * @param {object} user  người dùng hiện tại (cần laNhanVien)
 */
export function buildStaffMenu(can, user) {
  return STAFF_MENU.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.staffOnly) return Boolean(user && user.laNhanVien);
      return !item.permission || can(item.permission[0], item.permission[1]);
    }),
  })).filter((group) => group.items.length > 0);
}

// Menu header trang khách hàng (CustomerLayout của Trọng dùng)
export const CUSTOMER_MENU = [
  { label: 'Trang chủ', path: '/' },
  { label: 'Tìm homestay', path: '/search' },
  { label: 'Ưu đãi & chính sách', path: '/policy' },
  { label: 'Liên hệ', path: '/policy#lien-he' },
];

export const CUSTOMER_ACCOUNT_MENU = [
  { label: 'Hồ sơ', path: '/profile' },
  { label: 'Đơn của tôi', path: PATHS.MY_BOOKINGS },
];

// Trang đầu tiên sau khi đăng nhập, theo vai trò
const ROLE_HOME = {
  [ROLE.KHACH_HANG]: '/',
  [ROLE.LE_TAN]: PATHS.ROOM_BOARD,
  [ROLE.NHAN_VIEN]: PATHS.CLEANING,
  [ROLE.QUAN_TRI]: PATHS.DASHBOARD,
};

export function getHomePath(maVT) {
  return ROLE_HOME[maVT] || '/';
}

/**
 * Người dùng có mở được đường dẫn này không, xét theo quyền của mục menu nhân viên tương ứng.
 * Dùng khi đăng nhập xong muốn quay lại trang cũ: trang cũ có thể là của tài khoản trước
 * (đăng xuất admin ở /admin/params rồi đăng nhập lễ tân) nên phải kiểm tra lại.
 * Đường dẫn không thuộc menu nhân viên (trang khách, hồ sơ…) coi là mở được; ProtectedRoute vẫn chặn sau.
 */
export function canOpenPath(pathname, can, user) {
  if (!pathname) return false;
  const items = STAFF_MENU.flatMap((g) => g.items)
    .filter((it) => pathname === it.path || pathname.startsWith(`${it.path}/`))
    .sort((a, b) => b.path.length - a.path.length);
  if (items.length === 0) return true;
  const item = items[0];
  if (item.staffOnly) return Boolean(user && user.laNhanVien);
  return !item.permission || can(item.permission[0], item.permission[1]);
}
