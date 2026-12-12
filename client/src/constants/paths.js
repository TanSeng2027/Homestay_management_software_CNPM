// Đường dẫn các trang. AppRoutes.jsx (Sang) và menu.js import từ đây để không gõ lại chuỗi.
// Mỗi người chỉ thêm dòng cho trang của mình.
export const PATHS = {
  // Tài – đặt phòng, phòng, homestay, khách hàng
  BOOKING: '/dat-phong', // MH08 ?maHomestay=&maPhong=&ngayNhan=&ngayTra=&soNguoiLon=&soTreEm=
  MY_BOOKINGS: '/don-cua-toi', // MH10
  MY_BOOKING_DETAIL: '/don-cua-toi/:maDP', // MH34
  HOMESTAY_INFO: '/quan-ly/homestay', // MH11
  ROOMS: '/quan-ly/phong', // MH12
  ROOM_TYPES: '/quan-ly/loai-phong', // MH41
  CONFIRM_BOOKING: '/le-tan/xac-nhan-dat-phong', // MH13
  BOOKING_LIST: '/le-tan/don-dat-phong', // MH37
  WALK_IN_BOOKING: '/le-tan/dat-phong-tai-quay', // MH38 ?maKH=
  CUSTOMERS: '/le-tan/khach-hang', // MH39 ?ma=KH000001
};

/** toPath(PATHS.MY_BOOKING_DETAIL, { maDP: 'DP000001' }) -> '/don-cua-toi/DP000001' */
export function toPath(pattern, params = {}) {
  return pattern.replace(/:(\w+)/g, (_, key) => encodeURIComponent(params[key] ?? ''));
}
