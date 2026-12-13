// Nhãn loại yêu cầu phê duyệt (khớp APPROVAL_TYPE phía server)
export const APPROVAL_TYPES = [
  { value: 'HOAN_TIEN', label: 'Hoàn tiền' },
  { value: 'DEN_BU', label: 'Đền bù' },
  { value: 'GIAM_GIA', label: 'Giảm giá đặc biệt' },
  { value: 'DOI_CHINH_SACH_GIA', label: 'Đổi chính sách giá' },
  { value: 'GIA_HAN', label: 'Gia hạn trả phòng' },
  { value: 'VAT_TU', label: 'Bổ sung vật tư' },
  { value: 'DOI_CA', label: 'Đổi ca' },
];

export const approvalTypeLabel = (v) => APPROVAL_TYPES.find((t) => t.value === v)?.label || v;

export const STAFF_ROLES = [
  { value: 'LE_TAN', label: 'Lễ tân' },
  { value: 'BUONG_PHONG', label: 'Buồng phòng' },
  { value: 'PHUC_VU', label: 'Phục vụ F&B' },
  { value: 'KE_TOAN', label: 'Kế toán' },
  { value: 'QUAN_LY', label: 'Quản lý' },
];

export const roleLabel = (v) => STAFF_ROLES.find((r) => r.value === v)?.label || v;

const HISTORY_LABELS = { DE_XUAT: 'Đề xuất', CAP_NHAT: 'Cập nhật', DUYET: 'Phê duyệt', TU_CHOI: 'Từ chối', TRA_VE: 'Trả về' };
export const historyLabel = (v) => HISTORY_LABELS[v] || v;
