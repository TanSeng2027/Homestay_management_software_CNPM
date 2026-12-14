// Người phụ trách: Nguyễn Đức Trọng
// Dữ liệu thông báo mẫu dành cho nhân viên (chưa có bảng ThongBao).
// Thông báo của khách KHÔNG còn là dữ liệu mẫu: được suy ra từ đơn của từng tài khoản (customerNotifications.js).
// Thông báo nhân viên có `quyen: [mã chức năng, hành động]`: useNotifications lọc theo quyền người đang đăng nhập.

const gioTruoc = (soGio) =>
  new Date(Date.now() - soGio * 60 * 60 * 1000).toISOString();

export const THONG_BAO_NHAN_VIEN = [
  {
    id: 'NV-DAT-PHONG-MOI',
    loai: 'DAT_PHONG',
    tieuDe: 'Có 2 đơn đặt phòng mới chờ xác nhận',
    moTa: 'Có hai đơn đặt phòng mới cần được kiểm tra thông tin và xác nhận trước khi hết thời hạn xử lý.',
    thoiGian: gioTruoc(0.5),
    daDoc: false,
    link: '/le-tan/xac-nhan-dat-phong',
    quyen: ['CN09', 'duyet'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-P203-DON-PHONG',
    loai: 'HE_THONG',
    tieuDe: 'Phòng P203 cần dọn trước 14:00',
    moTa: 'Phòng P203 vừa hoàn tất lượt lưu trú trước đó. Nhân viên buồng phòng vui lòng kiểm tra và dọn phòng.',
    thoiGian: gioTruoc(2),
    daDoc: false,
    link: '/buong-phong/phong-can-don',
    quyen: ['CN14', 'xem'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-CHI-VUOT-HAN-MUC',
    loai: 'THANH_TOAN',
    tieuDe: 'Yêu cầu chi vượt hạn mức chờ duyệt',
    moTa: 'Một yêu cầu chi phí đang vượt hạn mức được phân quyền. Vui lòng kiểm tra và thực hiện phê duyệt.',
    thoiGian: gioTruoc(5),
    daDoc: false,
    link: '/quan-ly/phe-duyet',
    quyen: ['CN17', 'duyet'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-DP000006-BAO-CAO',
    loai: 'DANH_GIA',
    tieuDe: 'Khách DP000006 báo cáo đánh giá',
    moTa: 'Một đánh giá liên quan đến đơn DP000006 đã được khách hàng báo cáo. Vui lòng kiểm tra nội dung.',
    thoiGian: gioTruoc(26),
    daDoc: true,
    link: '/admin/reviews',
    quyen: ['CN21', 'xem'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-CA-CHIEU-BAN-GIAO',
    loai: 'HE_THONG',
    tieuDe: 'Ca chiều chưa bàn giao',
    moTa: 'Hệ thống ghi nhận ca chiều chưa hoàn tất thao tác bàn giao. Nhân viên phụ trách vui lòng kiểm tra.',
    thoiGian: gioTruoc(44),
    daDoc: false,
    link: '/giao-ca',
    quyen: ['CN16', 'xem'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-DP000008-MOI',
    loai: 'DAT_PHONG',
    tieuDe: 'Có đơn đặt phòng mới từ khách hàng',
    moTa: 'Đơn đặt phòng DP000008 vừa được tạo. Vui lòng kiểm tra tình trạng phòng và thông tin khách hàng.',
    thoiGian: gioTruoc(68),
    daDoc: true,
    link: '/le-tan/xac-nhan-dat-phong',
    quyen: ['CN09', 'duyet'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-BAO-TRI-001',
    loai: 'HE_THONG',
    tieuDe: 'Lịch bảo trì thiết bị định kỳ',
    moTa: 'Khu vực tầng 2 có lịch kiểm tra thiết bị định kỳ. Nhân viên liên quan vui lòng phối hợp thực hiện.',
    thoiGian: gioTruoc(90),
    daDoc: true,
    link: '/quan-ly/phong',
    quyen: ['CN06', 'sua'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-DP000009-THANH-TOAN',
    loai: 'THANH_TOAN',
    tieuDe: 'Đã ghi nhận thanh toán DP000009',
    moTa: 'Hệ thống đã ghi nhận thanh toán của đơn DP000009. Nhân viên có thể tiếp tục xử lý hồ sơ đặt phòng.',
    thoiGian: gioTruoc(120),
    daDoc: false,
    link: '/ke-toan/giao-dich',
    quyen: ['CN18', 'xem'], // chỉ vai trò có quyền này mới thấy
  },
  {
    id: 'NV-DANH-GIA-MOI',
    loai: 'DANH_GIA',
    tieuDe: 'Có đánh giá mới từ khách hàng',
    moTa: 'Một khách hàng vừa gửi đánh giá về chất lượng dịch vụ. Vui lòng kiểm tra nội dung đánh giá.',
    thoiGian: gioTruoc(160),
    daDoc: true,
    link: '/admin/reviews',
    quyen: ['CN21', 'xem'], // chỉ vai trò có quyền này mới thấy
  },
];
