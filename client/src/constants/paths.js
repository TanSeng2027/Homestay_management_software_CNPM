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

// Nhân – lưu trú, dịch vụ, buồng phòng, thanh toán, hóa đơn
Object.assign(PATHS, {
  PAYMENT: '/thanh-toan/:maDP', // MH09
  ROOM_BOARD: '/le-tan/so-do-phong', // MH15
  CHECK_IN: '/le-tan/nhan-phong', // MH16 ?q=DP000001
  CHECK_OUT_LIST: '/le-tan/tra-phong', // MH17A
  CHECK_OUT_STAY: '/le-tan/tra-phong/:maHoSo', // MH17B (kiểm tra phòng)
  CHECK_OUT_BILL: '/le-tan/tra-phong/:maHoSo/bang-ke', // MH17C
  CHECK_OUT_PAY: '/le-tan/tra-phong/:maHoSo/thanh-toan', // MH17D
  CHECK_OUT_DONE: '/le-tan/tra-phong/:maHoSo/hoan-tat', // MH17E
  INVOICES: '/le-tan/hoa-don', // MH24 ?ma=HD000001
  SERVICE_RECORD: '/phuc-vu/ghi-nhan-dich-vu', // MH18
  SERVICE_CATALOG: '/quan-ly/dich-vu', // MH40
  CLEANING: '/buong-phong/phong-can-don', // MH19
});

// Nam – phê duyệt, tài chính, báo cáo, nhân sự, vật tư, giao ca
Object.assign(PATHS, {
  STAFF_SHIFTS: '/quan-ly/nhan-vien', // MH14
  MY_SHIFTS: '/ca-cua-toi', // MH42
  SUPPLIES: '/buong-phong/vat-tu', // MH20 (MH19 đã trỏ tới đường dẫn này)
  SUPPLY_APPROVAL: '/quan-ly/kho-vat-tu', // MH43
  APPROVALS: '/quan-ly/phe-duyet', // MH22
  TRANSACTIONS: '/ke-toan/giao-dich', // MH23
  REVENUE_REPORT: '/ke-toan/bao-cao-doanh-thu', // MH25
  DASHBOARD: '/quan-ly/tong-quan', // MH26
  OCCUPANCY_REPORT: '/quan-ly/bao-cao-cong-suat', // MH44
  HANDOVER: '/giao-ca', // MH21
});
