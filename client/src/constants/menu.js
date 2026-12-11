// Người phụ trách: Lữ Chiến Tấn Sang
// Menu thanh bên trang nhân viên (6 nhóm) và menu header trang khách.
// StaffLayout (Trọng) gọi buildStaffMenu(can, user) để chỉ hiện mục người dùng có quyền xem.
//
// Thêm màn hình mới: thêm 1 dòng vào đúng nhóm { label, path, icon, permission: [CN.xxx, ACTION.XEM] }
// và thêm Route tương ứng trong routes/AppRoutes.jsx. `icon` là tên icon, layout tự đổi sang component.

import { CN, ACTION, ROLE } from './permissions';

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
      { label: 'Danh sách đơn', path: '/reception/bookings', icon: 'list', permission: [CN.DAT_PHONG, ACTION.XEM] },
      { label: 'Xác nhận đặt phòng', path: '/reception/bookings/confirm', icon: 'check-circle', permission: [CN.DAT_PHONG, ACTION.DUYET] },
      { label: 'Đặt phòng tại quầy', path: '/reception/walk-in', icon: 'plus-circle', permission: [CN.DAT_PHONG, ACTION.THEM] },
      { label: 'Khách hàng', path: '/reception/customers', icon: 'user', permission: [CN.KHACH_HANG, ACTION.XEM] },
      { label: 'Hóa đơn', path: '/reception/invoices', icon: 'receipt', permission: [CN.THANH_TOAN, ACTION.XEM] },
    ],
  },
  {
    key: 'homestay',
    label: 'Homestay, phòng & nhân sự',
    icon: 'home',
    items: [
      { label: 'Thông tin homestay', path: '/manager/homestay', icon: 'home', permission: [CN.HOMESTAY, ACTION.XEM] },
      { label: 'Phòng & lịch phòng', path: '/manager/rooms', icon: 'door', permission: [CN.PHONG, ACTION.XEM] },
      { label: 'Loại phòng', path: '/manager/room-types', icon: 'layers', permission: [CN.PHONG, ACTION.XEM] },
      { label: 'Dịch vụ', path: '/manager/services', icon: 'coffee', permission: [CN.DICH_VU, ACTION.XEM] },
      { label: 'Nhân viên & phân ca', path: '/manager/staff', icon: 'id-card', permission: [CN.NHAN_SU, ACTION.XEM] },
    ],
  },
  {
    key: 'van-hanh',
    label: 'Vận hành lưu trú',
    icon: 'bed',
    items: [
      { label: 'Sơ đồ phòng hôm nay', path: '/reception/room-board', icon: 'grid', permission: [CN.LUU_TRU, ACTION.XEM] },
      { label: 'Nhận phòng', path: '/reception/check-in', icon: 'log-in', permission: [CN.LUU_TRU, ACTION.THEM] },
      { label: 'Trả phòng', path: '/reception/checkout', icon: 'log-out', permission: [CN.LUU_TRU, ACTION.SUA] },
      { label: 'Ghi nhận dịch vụ', path: '/service/records', icon: 'clipboard', permission: [CN.GHI_NHAN_DICH_VU, ACTION.XEM] },
      { label: 'Phòng cần dọn', path: '/housekeeping/cleaning', icon: 'broom', permission: [CN.BUONG_PHONG, ACTION.XEM] },
      { label: 'Vật tư & đồ vải', path: '/housekeeping/supplies', icon: 'package', permission: [CN.VAT_TU, ACTION.XEM] },
      { label: 'Kho vật tư', path: '/manager/supply-approval', icon: 'archive', permission: [CN.VAT_TU, ACTION.DUYET] },
      { label: 'Giao nhận ca', path: '/handover', icon: 'repeat', permission: [CN.GIAO_CA, ACTION.XEM] },
      { label: 'Lịch ca của tôi', path: '/my-shift', icon: 'clock', staffOnly: true },
    ],
  },
  {
    key: 'tai-chinh',
    label: 'Tài chính & báo cáo',
    icon: 'chart',
    items: [
      { label: 'Tổng quan', path: '/manager/dashboard', icon: 'dashboard', permission: [CN.BAO_CAO, ACTION.XEM] },
      { label: 'Phê duyệt', path: '/manager/approvals', icon: 'check-square', permission: [CN.PHE_DUYET, ACTION.XEM] },
      { label: 'Giao dịch & đối soát', path: '/accountant/transactions', icon: 'credit-card', permission: [CN.GIAO_DICH, ACTION.XEM] },
      { label: 'Doanh thu & thuế', path: '/accountant/revenue', icon: 'bar-chart', permission: [CN.BAO_CAO, ACTION.XEM] },
      { label: 'Công suất & dịch vụ', path: '/manager/occupancy', icon: 'pie-chart', permission: [CN.BAO_CAO, ACTION.XEM] },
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
  { label: 'Đơn của tôi', path: '/my-bookings' },
];

// Trang đầu tiên sau khi đăng nhập, theo vai trò
const ROLE_HOME = {
  [ROLE.KHACH_HANG]: '/',
  [ROLE.LE_TAN]: '/reception/room-board',
  [ROLE.BUONG_PHONG]: '/housekeeping/cleaning',
  [ROLE.PHUC_VU]: '/service/records',
  [ROLE.KE_TOAN]: '/accountant/transactions',
  [ROLE.QUAN_LY]: '/manager/dashboard',
  [ROLE.CHU_HOMESTAY]: '/manager/dashboard',
  [ROLE.QUAN_TRI]: '/admin/users',
};

export function getHomePath(maVT) {
  return ROLE_HOME[maVT] || '/';
}
