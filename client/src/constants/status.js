// Người phụ trách: Nguyễn Đức Trọng
// Nhãn và màu của StatusBadge theo design system (luôn có chữ, không chỉ dùng màu).
// Mã trạng thái lấy theo server/src/constants/status.js. Thêm loại mới: thêm một khối vào STATUS.
//   <StatusBadge type="booking" status="CHO_XAC_NHAN" />  ->  Chờ xác nhận (vàng)

export const STATUS = {
  room: {
    SAN_SANG: { label: 'Sẵn sàng', color: 'green' },
    DA_DAT: { label: 'Đã đặt', color: 'blue' },
    DANG_CO_KHACH: { label: 'Đang có khách', color: 'purple' },
    CHO_DON: { label: 'Chờ dọn', color: 'yellow' },
    DANG_DON: { label: 'Đang dọn', color: 'orange' },
    BAO_TRI: { label: 'Bảo trì', color: 'red' },
  },
  booking: {
    CHO_XAC_NHAN: { label: 'Chờ xác nhận', color: 'yellow' },
    DA_XAC_NHAN: { label: 'Đã xác nhận', color: 'blue' },
    DANG_O: { label: 'Đang lưu trú', color: 'purple' },
    HOAN_TAT: { label: 'Hoàn tất', color: 'green' },
    DA_HUY: { label: 'Đã hủy', color: 'gray' },
  },
  stay: {
    DANG_LUU_TRU: { label: 'Chưa kiểm tra', color: 'gray' },
    DANG_KIEM_TRA: { label: 'Đang kiểm tra', color: 'orange' },
    SAN_SANG_THANH_TOAN: { label: 'Sẵn sàng thanh toán', color: 'blue' },
    DA_TRA_PHONG: { label: 'Đã trả', color: 'green' },
    QUA_GIO: { label: 'Quá giờ', color: 'red' },
  },
  invoice: {
    CHO_THANH_TOAN: { label: 'Chờ thanh toán', color: 'yellow' },
    DA_THANH_TOAN: { label: 'Đã thanh toán', color: 'green' },
    DA_HUY: { label: 'Đã hủy', color: 'gray' },
    TAM: { label: 'Hóa đơn tạm', color: 'blue' },
  },
  approval: {
    CHO_DUYET: { label: 'Chờ duyệt', color: 'yellow' },
    DA_DUYET: { label: 'Đã duyệt', color: 'green' },
    TU_CHOI: { label: 'Từ chối', color: 'red' },
    TRA_VE: { label: 'Trả về bổ sung', color: 'blue' },
    KHONG: { label: 'Không cần duyệt', color: 'gray' },
  },
  reconcile: {
    CHO_DOI_SOAT: { label: 'Chờ đối soát', color: 'yellow' },
    DA_KHOP: { label: 'Đã khớp', color: 'green' },
    SAI_LECH: { label: 'Có sai lệch', color: 'red' },
  },
  homestay: {
    NHAP: { label: 'Bản nháp', color: 'gray' },
    CHO_DUYET: { label: 'Chờ duyệt', color: 'yellow' },
    DA_DUYET: { label: 'Đã duyệt', color: 'green' },
    TU_CHOI: { label: 'Bị từ chối', color: 'red' },
  },
  task: {
    CHO_NHAN: { label: 'Chờ nhận', color: 'yellow' },
    DANG_LAM: { label: 'Đang làm', color: 'orange' },
    HOAN_TAT: { label: 'Hoàn tất', color: 'green' },
  },
  review: {
    HIEN_THI: { label: 'Hiển thị', color: 'green' },
    DA_AN: { label: 'Đã ẩn', color: 'gray' },
    DA_XOA: { label: 'Đã xóa', color: 'red' },
    BI_BAO_CAO: { label: 'Bị báo cáo', color: 'red' },
  },
  account: {
    HOAT_DONG: { label: 'Hoạt động', color: 'green' },
    DA_KHOA: { label: 'Đã khóa', color: 'gray' },
  },
  supply: {
    DU: { label: 'Đủ', color: 'green' },
    DUOI_NGUONG: { label: 'Dưới ngưỡng', color: 'red' },
  },
  supplyMove: {
    NHAP: { label: 'Nhập', color: 'green' },
    XUAT: { label: 'Xuất', color: 'blue' },
  },
  attendance: {
    DUNG_GIO: { label: 'Đúng giờ', color: 'green' },
    DI_TRE: { label: 'Đi trễ', color: 'orange' },
    VANG: { label: 'Vắng', color: 'red' },
  },
  handover: {
    CHO_XAC_NHAN: { label: 'Chờ xác nhận', color: 'yellow' },
    DA_NHAN: { label: 'Đã nhận', color: 'green' },
    SAI_LECH: { label: 'Có sai lệch', color: 'red' },
  },
};

/** "CHO_XAC_NHAN" -> "Cho xac nhan" khi chưa khai báo nhãn (vẫn hiện được, không vỡ trang). */
const humanize = (code) => String(code).toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** Lấy { label, color } của một trạng thái; không có trong bảng thì trả nhãn tạm màu xám. */
export function getStatus(type, status) {
  if (status === null || status === undefined || status === '') return { label: '—', color: 'gray' };
  return STATUS[type]?.[status] || { label: humanize(status), color: 'gray' };
}

/** Danh sách lựa chọn cho ô lọc: statusOptions('booking') -> [{ value, label }] */
export function statusOptions(type) {
  return Object.entries(STATUS[type] || {}).map(([value, s]) => ({ value, label: s.label }));
}
