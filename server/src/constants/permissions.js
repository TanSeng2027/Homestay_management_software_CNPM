// Người phụ trách: Lữ Chiến Tấn Sang
// Mã chức năng (bảng ChucNang), hành động (cột của bảng PhanQuyen) và mã vai trò (bảng VaiTro).
// Giữ khớp với server/database/seed.sql và client/src/constants/menu.js.
//
// Dùng trong route:
//   const { CN, ACTION } = require('../constants/permissions');
//   router.post('/', auth, can(CN.DAT_PHONG, ACTION.THEM), validate(schema.create), controller.create);
//
// Phần của Tài, Nhân, Nam gọi theo tên nghiệp vụ, vẫn dùng được (xem khối P bên dưới):
//   const P = require('../constants/permissions');
//   router.get('/', auth, can(P.QUAN_LY_PHONG, 'XEM'), ctrl.list);

const CN = Object.freeze({
  // Nhóm Hệ thống
  TAI_KHOAN: 'CN01', // UC04 – Quản lý tài khoản
  PHAN_QUYEN: 'CN02', // UC04 – Phân quyền theo vai trò
  THAM_SO: 'CN03', // Cấu hình tham số
  NHAT_KY: 'CN04', // Nhật ký hệ thống

  // Nhóm Homestay & phòng
  HOMESTAY: 'CN05', // UC11 – Thông tin homestay
  PHONG: 'CN06', // UC12 – Loại phòng, phòng, lịch phòng
  DICH_VU: 'CN07', // MH40 – Danh mục dịch vụ, bảng giá
  NHAN_SU: 'CN08', // UC14 – Nhân viên, phân ca

  // Nhóm Đặt phòng & lưu trú
  DAT_PHONG: 'CN09', // UC08, UC10, UC13 – Đơn đặt phòng
  KHACH_HANG: 'CN10', // MH39 – Khách hàng
  LUU_TRU: 'CN11', // UC15, UC16 – Nhận phòng, trả phòng
  THANH_TOAN: 'CN12', // UC09 – Thanh toán, hóa đơn

  // Nhóm Vận hành
  GHI_NHAN_DICH_VU: 'CN13', // UC17
  BUONG_PHONG: 'CN14', // UC18 – Dọn & kiểm tra phòng
  VAT_TU: 'CN15', // UC19
  GIAO_CA: 'CN16', // UC20

  // Nhóm Tài chính
  PHE_DUYET: 'CN17', // UC21
  GIAO_DICH: 'CN18', // UC22 – Giao dịch, đối soát

  // Nhóm Báo cáo & đánh giá
  BAO_CAO: 'CN19', // UC23 – Báo cáo, tổng quan
  KIEM_DUYET_HOMESTAY: 'CN20', // UC25
  QUAN_LY_DANH_GIA: 'CN21', // UC26

  // Bổ sung khi ráp nối phần Tài, Nhân, Nam
  DAT_PHONG_TRUC_TUYEN: 'CN22', // UC07, UC08, UC10 – Khách tự đặt / xem / hủy đơn của mình (lễ tân đặt hộ)
  CHAM_CONG: 'CN23', // MH20 – Ca của tôi, chấm công vào/ra, xin đổi ca (mọi nhân viên)
});

// Tên nghiệp vụ mà route của Tài, Nhân, Nam dùng -> mã chức năng trong bảng ChucNang.
// Một mã CN có thể gánh nhiều tên. Thêm tên mới thì thêm vào đây, không cần thêm dòng PhanQuyen.
const P = Object.freeze({
  QUAN_LY_HOMESTAY: CN.HOMESTAY,
  QUAN_LY_PHONG: CN.PHONG,
  DANH_MUC_DICH_VU: CN.DICH_VU,
  NHAN_SU: CN.NHAN_SU,
  DAT_PHONG: CN.DAT_PHONG_TRUC_TUYEN,
  XAC_NHAN_DAT_PHONG: CN.DAT_PHONG,
  QUAN_LY_KHACH_HANG: CN.KHACH_HANG,
  NHAN_PHONG: CN.LUU_TRU,
  TRA_PHONG: CN.LUU_TRU,
  THANH_TOAN: CN.THANH_TOAN,
  HOA_DON: CN.THANH_TOAN,
  GHI_NHAN_DICH_VU: CN.GHI_NHAN_DICH_VU,
  DON_PHONG: CN.BUONG_PHONG,
  VAT_TU: CN.VAT_TU,
  GIAO_CA: CN.GIAO_CA,
  CHAM_CONG: CN.CHAM_CONG,
  PHE_DUYET: CN.PHE_DUYET,
  GIAO_DICH: CN.GIAO_DICH,
  BAO_CAO: CN.BAO_CAO,
});

// Tên khóa trùng tên cột trong bảng PhanQuyen (Xem, Them, Sua, Xoa, Duyet, Xuat) sau khi hạ chữ đầu.
const ACTION = Object.freeze({
  XEM: 'xem',
  THEM: 'them',
  SUA: 'sua',
  XOA: 'xoa',
  DUYET: 'duyet',
  XUAT: 'xuat',
});

const ACTIONS = Object.freeze(Object.values(ACTION));

const ROLE = Object.freeze({
  KHACH_HANG: 'KH',
  LE_TAN: 'LT',
  BUONG_PHONG: 'BP',
  PHUC_VU: 'FB',
  KE_TOAN: 'KT',
  QUAN_LY: 'QL',
  CHU_HOMESTAY: 'CH',
  QUAN_TRI: 'QTV',
});

const STAFF_ROLES = Object.freeze([
  ROLE.LE_TAN,
  ROLE.BUONG_PHONG,
  ROLE.PHUC_VU,
  ROLE.KE_TOAN,
  ROLE.QUAN_LY,
  ROLE.CHU_HOMESTAY,
  ROLE.QUAN_TRI,
]);

module.exports = { ...P, P, CN, ACTION, ACTIONS, ROLE, STAFF_ROLES };
