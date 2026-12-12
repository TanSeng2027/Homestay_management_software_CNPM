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
