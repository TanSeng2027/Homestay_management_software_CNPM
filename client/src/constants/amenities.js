// Mã tiện nghi homestay. Dùng cho form MH11 và bộ lọc tìm kiếm.
export const AMENITIES = [
  { value: 'WIFI', label: 'Wifi' },
  { value: 'BEP_AN', label: 'Bếp ăn' },
  { value: 'THUE_XE_MAY', label: 'Thuê xe máy' },
  { value: 'SAN_BBQ', label: 'Sân BBQ' },
  { value: 'CHO_DE_XE', label: 'Chỗ để xe' },
  { value: 'HO_BOI', label: 'Hồ bơi' },
  { value: 'MAY_LANH', label: 'Máy lạnh' },
  { value: 'VIEW_DOI', label: 'View đồi thông' },
];

export const amenityLabel = (value) => AMENITIES.find((a) => a.value === value)?.label || value;
