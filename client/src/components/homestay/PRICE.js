// Người phụ trách: Nguyễn Đức Trọng
// Các khoảng giá cho ô "Mức giá" của thanh tìm kiếm.
export const PRICE_RANGES = [
  { value: '', label: 'Mọi mức giá', giaMin: '', giaMax: '' },
  { value: '0-500000', label: 'Dưới 500.000 đ', giaMin: '', giaMax: 500000 },
  { value: '500000-1000000', label: '500.000 – 1.000.000 đ', giaMin: 500000, giaMax: 1000000 },
  { value: '1000000-2000000', label: '1.000.000 – 2.000.000 đ', giaMin: 1000000, giaMax: 2000000 },
  { value: '2000000-', label: 'Trên 2.000.000 đ', giaMin: 2000000, giaMax: '' },
];

export function rangeValueOf(giaMin, giaMax) {
  const found = PRICE_RANGES.find((r) => String(r.giaMin) === String(giaMin ?? '') && String(r.giaMax) === String(giaMax ?? ''));
  return found ? found.value : '';
}
