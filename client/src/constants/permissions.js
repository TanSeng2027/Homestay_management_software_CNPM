// Người phụ trách: Lữ Chiến Tấn Sang
// Mã chức năng, hành động, vai trò – khớp server/src/constants/permissions.js.
//   const { can } = useAuth();
//   {can(CN.DAT_PHONG, ACTION.DUYET) && <button>Xác nhận</button>}

export const CN = Object.freeze({
  TAI_KHOAN: 'CN01',
  PHAN_QUYEN: 'CN02',
  THAM_SO: 'CN03',
  NHAT_KY: 'CN04',
  HOMESTAY: 'CN05',
  PHONG: 'CN06',
  DICH_VU: 'CN07',
  NHAN_SU: 'CN08',
  DAT_PHONG: 'CN09',
  KHACH_HANG: 'CN10',
  LUU_TRU: 'CN11',
  THANH_TOAN: 'CN12',
  GHI_NHAN_DICH_VU: 'CN13',
  BUONG_PHONG: 'CN14',
  VAT_TU: 'CN15',
  GIAO_CA: 'CN16',
  PHE_DUYET: 'CN17',
  GIAO_DICH: 'CN18',
  BAO_CAO: 'CN19',
  KIEM_DUYET_HOMESTAY: 'CN20',
  QUAN_LY_DANH_GIA: 'CN21',
  DAT_PHONG_TRUC_TUYEN: 'CN22', // khách tự đặt/xem/hủy đơn; lễ tân đặt hộ tại quầy
  CHAM_CONG: 'CN23', // ca của tôi, chấm công vào/ra
});

export const ACTION = Object.freeze({
  XEM: 'xem',
  THEM: 'them',
  SUA: 'sua',
  XOA: 'xoa',
  DUYET: 'duyet',
  XUAT: 'xuat',
});

export const ACTION_LABELS = [
  { key: ACTION.XEM, label: 'Xem' },
  { key: ACTION.THEM, label: 'Thêm' },
  { key: ACTION.SUA, label: 'Sửa' },
  { key: ACTION.XOA, label: 'Xóa' },
  { key: ACTION.DUYET, label: 'Duyệt' },
  { key: ACTION.XUAT, label: 'Xuất' },
];

export const ROLE = Object.freeze({
  KHACH_HANG: 'KH',
  LE_TAN: 'LT',
  BUONG_PHONG: 'BP',
  PHUC_VU: 'FB',
  KE_TOAN: 'KT',
  QUAN_LY: 'QL',
  CHU_HOMESTAY: 'CH',
  QUAN_TRI: 'QTV',
});

export const ROLE_OPTIONS = [
  { value: 'KH', label: 'Khách hàng' },
  { value: 'LT', label: 'Lễ tân' },
  { value: 'BP', label: 'Buồng phòng' },
  { value: 'FB', label: 'Phục vụ F&B' },
  { value: 'KT', label: 'Kế toán' },
  { value: 'QL', label: 'Quản lý' },
  { value: 'CH', label: 'Chủ Homestay' },
  { value: 'QTV', label: 'Quản trị viên' },
];
