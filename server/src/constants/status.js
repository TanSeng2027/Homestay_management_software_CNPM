// Mã trạng thái dùng chung cho server.
// Chủ file: Tài. Người khác chỉ THÊM dòng cho module của mình, không sửa mã đã có.
// Mã lưu trong CSDL ở cột MaTT (khóa ngoại tới bảng TrangThaiPhong, TrangThaiDP).

const ROOM_STATUS = Object.freeze({
  SAN_SANG: 'SAN_SANG', // Sẵn sàng
  DA_DAT: 'DA_DAT', // Đã đặt (chỉ dùng để hiển thị: phòng sẵn sàng có khách đến hôm nay)
  DANG_CO_KHACH: 'DANG_CO_KHACH', // Đang có khách
  CHO_DON: 'CHO_DON', // Chờ dọn
  DANG_DON: 'DANG_DON', // Đang dọn
  BAO_TRI: 'BAO_TRI', // Bảo trì
});

// Chuyển trạng thái phòng hợp lệ (roomService.changeStatus kiểm tra theo bảng này)
const ROOM_TRANSITIONS = Object.freeze({
  SAN_SANG: ['DANG_CO_KHACH', 'CHO_DON', 'BAO_TRI'],
  DANG_CO_KHACH: ['CHO_DON', 'BAO_TRI'],
  CHO_DON: ['DANG_DON', 'DANG_CO_KHACH', 'BAO_TRI', 'SAN_SANG'],
  DANG_DON: ['SAN_SANG', 'BAO_TRI', 'CHO_DON'],
  BAO_TRI: ['SAN_SANG', 'CHO_DON'],
});

const BOOKING_STATUS = Object.freeze({
  CHO_XAC_NHAN: 'CHO_XAC_NHAN', // Chờ xác nhận
  DA_XAC_NHAN: 'DA_XAC_NHAN', // Đã xác nhận
  DANG_O: 'DANG_O', // Đang lưu trú
  HOAN_TAT: 'HOAN_TAT', // Hoàn tất
  DA_HUY: 'DA_HUY', // Đã hủy (gồm cả đơn bị lễ tân từ chối)
});

const BOOKING_TRANSITIONS = Object.freeze({
  CHO_XAC_NHAN: ['DA_XAC_NHAN', 'DA_HUY'],
  DA_XAC_NHAN: ['DANG_O', 'DA_HUY'],
  DANG_O: ['HOAN_TAT'],
  HOAN_TAT: [],
  DA_HUY: [],
});

// Đơn ở các trạng thái này đang "giữ" phòng, dùng khi kiểm tra phòng trống
const ACTIVE_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.CHO_XAC_NHAN,
  BOOKING_STATUS.DA_XAC_NHAN,
  BOOKING_STATUS.DANG_O,
]);

const BOOKING_SOURCE = Object.freeze({
  WEBSITE: 'WEBSITE',
  TAI_QUAY: 'TAI_QUAY',
  DIEN_THOAI: 'DIEN_THOAI',
});

// Trạng thái kiểm duyệt homestay (UC11 gửi, UC25 của Sang duyệt)
const HOMESTAY_STATUS = Object.freeze({
  NHAP: 'NHAP',
  CHO_DUYET: 'CHO_DUYET',
  DA_DUYET: 'DA_DUYET',
  TU_CHOI: 'TU_CHOI',
});

module.exports = {
  ROOM_STATUS,
  ROOM_TRANSITIONS,
  BOOKING_STATUS,
  BOOKING_TRANSITIONS,
  ACTIVE_BOOKING_STATUSES,
  BOOKING_SOURCE,
  HOMESTAY_STATUS,
};

// ---- Nhân: lưu trú, buồng phòng, hóa đơn, thanh toán ----
const STAY_STATUS = Object.freeze({
  DANG_LUU_TRU: 'DANG_LUU_TRU', // khách đang ở, chưa yêu cầu kiểm tra phòng
  DANG_KIEM_TRA: 'DANG_KIEM_TRA', // đã gửi yêu cầu, chờ nhân viên
  SAN_SANG_THANH_TOAN: 'SAN_SANG_THANH_TOAN', // có kết quả kiểm tra, lập hóa đơn được
  DA_TRA_PHONG: 'DA_TRA_PHONG',
});

const INVOICE_STATUS = Object.freeze({
  CHO_THANH_TOAN: 'CHO_THANH_TOAN',
  DA_THANH_TOAN: 'DA_THANH_TOAN',
  DA_HUY: 'DA_HUY',
});

const TRANSACTION_TYPE = Object.freeze({ THU_COC: 'THU_COC', THANH_TOAN: 'THANH_TOAN', HOAN_TIEN: 'HOAN_TIEN' });
const PAYMENT_METHOD = Object.freeze({ TIEN_MAT: 'TIEN_MAT', CHUYEN_KHOAN: 'CHUYEN_KHOAN', VI_DIEN_TU: 'VI_DIEN_TU' });
const RECONCILE_STATUS = Object.freeze({ CHO_DOI_SOAT: 'CHO_DOI_SOAT', DA_KHOP: 'DA_KHOP', SAI_LECH: 'SAI_LECH' });

const HOUSEKEEPING_TASK = Object.freeze({ KIEM_TRA_TRA_PHONG: 'KIEM_TRA_TRA_PHONG', DON_PHONG: 'DON_PHONG' });
const TASK_STATUS = Object.freeze({ CHO_NHAN: 'CHO_NHAN', DANG_LAM: 'DANG_LAM', HOAN_TAT: 'HOAN_TAT' });
const INSPECTION_RESULT = Object.freeze({ DAT: 'DAT', HU_HONG: 'HU_HONG' });
// Dùng cho cả phí đền bù và giảm giá cần chủ homestay duyệt
const APPROVAL_STATE = Object.freeze({ KHONG: 'KHONG', CHO_DUYET: 'CHO_DUYET', DA_DUYET: 'DA_DUYET', TU_CHOI: 'TU_CHOI' });

Object.assign(module.exports, {
  STAY_STATUS,
  INVOICE_STATUS,
  TRANSACTION_TYPE,
  PAYMENT_METHOD,
  RECONCILE_STATUS,
  HOUSEKEEPING_TASK,
  TASK_STATUS,
  INSPECTION_RESULT,
  APPROVAL_STATE,
});

// ---- Nam: phê duyệt, nhân sự, vật tư, giao ca ----
const APPROVAL_STATUS = Object.freeze({ CHO_DUYET: 'CHO_DUYET', DA_DUYET: 'DA_DUYET', TU_CHOI: 'TU_CHOI', TRA_VE: 'TRA_VE' });
const APPROVAL_TYPE = Object.freeze({
  HOAN_TIEN: 'HOAN_TIEN',
  DEN_BU: 'DEN_BU',
  GIAM_GIA: 'GIAM_GIA',
  DOI_CHINH_SACH_GIA: 'DOI_CHINH_SACH_GIA',
  GIA_HAN: 'GIA_HAN',
  VAT_TU: 'VAT_TU',
  DOI_CA: 'DOI_CA',
});
const ATTENDANCE_STATUS = Object.freeze({ DUNG_GIO: 'DUNG_GIO', DI_TRE: 'DI_TRE', VANG: 'VANG' });
const SUPPLY_TX_TYPE = Object.freeze({ NHAP: 'NHAP', XUAT: 'XUAT' });
const HANDOVER_STATUS = Object.freeze({ CHO_XAC_NHAN: 'CHO_XAC_NHAN', DA_NHAN: 'DA_NHAN', SAI_LECH: 'SAI_LECH' });

Object.assign(module.exports, { APPROVAL_STATUS, APPROVAL_TYPE, ATTENDANCE_STATUS, SUPPLY_TX_TYPE, HANDOVER_STATUS });
