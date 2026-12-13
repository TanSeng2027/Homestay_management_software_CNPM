// Nhóm dịch vụ và hạng mục doanh thu (khớp validators/service.schema.js phía server)
export const SERVICE_GROUPS = [
  { value: 'AN_UONG', label: 'Ăn uống' },
  { value: 'DI_CHUYEN', label: 'Di chuyển' },
  { value: 'GIAT_UI', label: 'Giặt ủi' },
  { value: 'TOUR', label: 'Tour & trải nghiệm' },
  { value: 'KHAC', label: 'Khác' },
];

export const REVENUE_CATEGORIES = [
  { value: 'AN_UONG', label: 'Dịch vụ ăn uống' },
  { value: 'THUE_XE', label: 'Thuê xe' },
  { value: 'GIAT_UI', label: 'Giặt ủi' },
  { value: 'TOUR', label: 'Tour & trải nghiệm' },
  { value: 'KHAC', label: 'Khác' },
];

export const PAYMENT_METHODS = [
  { value: 'TIEN_MAT', label: 'Tiền mặt', icon: '💵' },
  { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản', icon: '🏦' },
  { value: 'VI_DIEN_TU', label: 'Ví điện tử', icon: '📱' },
];

export const labelOf = (list, value) => list.find((x) => x.value === value)?.label || value;

export const serviceCode = (maDV) => `DV${String(maDV).padStart(2, '0')}`;

// Tài khoản nhận chuyển khoản hiển thị trên màn hình thanh toán (đặt trong client/.env)
export const BANK_INFO = {
  bankId: import.meta.env.VITE_BANK_ID || 'VCB',
  bankName: import.meta.env.VITE_BANK_NAME || 'Vietcombank',
  accountNo: import.meta.env.VITE_BANK_ACCOUNT || '0000000000',
  accountName: import.meta.env.VITE_BANK_ACCOUNT_NAME || 'HOMESTAY GOC NHO',
};

/** Ảnh mã VietQR cho số tiền và nội dung chuyển khoản */
export const vietQrUrl = (amount, content) =>
  `https://img.vietqr.io/image/${BANK_INFO.bankId}-${BANK_INFO.accountNo}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(content)}&accountName=${encodeURIComponent(BANK_INFO.accountName)}`;
