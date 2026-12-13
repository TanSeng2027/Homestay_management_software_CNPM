// Người phụ trách: Nguyễn Đức Trọng
// Chuyển điều kiện tìm kiếm <-> chuỗi trên URL (/search?diaDiem=...). Nhờ vậy F5 hoặc gửi link vẫn giữ kết quả.

export const SORT_OPTIONS = [
  { value: 'phu_hop', label: 'Phù hợp nhất' },
  { value: 'gia_tang', label: 'Giá thấp → cao' },
  { value: 'danh_gia', label: 'Đánh giá cao' },
];

export const PRICE_MIN = 300000;
export const PRICE_MAX = 2000000;

// Tiện nghi lọc được – trùng tên trong cột Homestay.TienNghi
export const AMENITY_FILTERS = ['Wifi', 'Bếp ăn', 'Thuê xe máy', 'Sân BBQ', 'Hồ bơi'];

export const ROOM_TYPE_FILTERS = [
  { value: '', label: 'Tất cả loại phòng' },
  { value: 'đơn', label: 'Phòng đơn' },
  { value: 'đôi', label: 'Phòng đôi' },
  { value: 'gia đình', label: 'Phòng gia đình' },
  { value: 'Bungalow', label: 'Bungalow' },
];

export const EMPTY_FILTERS = {
  diaDiem: '',
  ngayNhan: '',
  ngayTra: '',
  soNguoiLon: 2,
  soTreEm: 0,
  giaMax: '',
  giaMin: '',
  tienNghi: [],
  soSao: '',
  loaiPhong: '',
  sapXep: 'phu_hop',
  page: 1,
};

/** URLSearchParams -> object điều kiện */
export function readSearch(params) {
  const num = (key, def) => {
    const v = params.get(key);
    return v === null || v === '' ? def : Number(v);
  };
  return {
    ...EMPTY_FILTERS,
    diaDiem: params.get('diaDiem') || '',
    ngayNhan: params.get('ngayNhan') || '',
    ngayTra: params.get('ngayTra') || '',
    soNguoiLon: num('soNguoiLon', 2),
    soTreEm: num('soTreEm', 0),
    giaMin: num('giaMin', ''),
    giaMax: num('giaMax', ''),
    tienNghi: (params.get('tienNghi') || '').split(',').filter(Boolean),
    soSao: num('soSao', ''),
    loaiPhong: params.get('loaiPhong') || '',
    sapXep: params.get('sapXep') || 'phu_hop',
    page: num('page', 1),
  };
}

/** object điều kiện -> chuỗi query (bỏ giá trị mặc định / rỗng) */
export function toQueryString(values) {
  const p = new URLSearchParams();
  const put = (k, v) => {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  };
  put('diaDiem', values.diaDiem?.trim());
  put('ngayNhan', values.ngayNhan);
  put('ngayTra', values.ngayTra);
  put('soNguoiLon', values.soNguoiLon);
  if (values.soTreEm) put('soTreEm', values.soTreEm);
  put('giaMin', values.giaMin);
  put('giaMax', values.giaMax);
  put('tienNghi', values.tienNghi);
  put('soSao', values.soSao);
  put('loaiPhong', values.loaiPhong);
  if (values.sapXep && values.sapXep !== 'phu_hop') put('sapXep', values.sapXep);
  if (values.page && values.page > 1) put('page', values.page);
  return p.toString();
}

/** object điều kiện -> tham số gửi API */
export function toApiParams(values, pageSize = 9) {
  const hasDates = values.ngayNhan && values.ngayTra;
  return {
    diaDiem: values.diaDiem?.trim(),
    ngayNhan: hasDates ? values.ngayNhan : undefined,
    ngayTra: hasDates ? values.ngayTra : undefined,
    soKhach: (Number(values.soNguoiLon) || 0) + (Number(values.soTreEm) || 0) || undefined,
    giaMin: values.giaMin,
    giaMax: values.giaMax,
    tienNghi: values.tienNghi,
    soSao: values.soSao,
    loaiPhong: values.loaiPhong,
    sapXep: values.sapXep,
    page: values.page,
    pageSize,
  };
}

/** Kiểm tra ngày trước khi tìm: trả về câu lỗi hoặc ''. */
export function validateDates(ngayNhan, ngayTra, today = new Date()) {
  if (!ngayNhan && !ngayTra) return '';
  if (!ngayNhan || !ngayTra) return 'Chọn cả ngày nhận và ngày trả phòng';
  const t = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const [y1, m1, d1] = ngayNhan.split('-').map(Number);
  if (new Date(y1, m1 - 1, d1) < t) return 'Ngày nhận phòng không được ở quá khứ';
  if (ngayTra <= ngayNhan) return 'Ngày trả phòng phải sau ngày nhận phòng';
  return '';
}

/** Số đêm giữa hai ngày 'YYYY-MM-DD' */
export function nightsBetween(ngayNhan, ngayTra) {
  if (!ngayNhan || !ngayTra) return 0;
  return Math.round((Date.parse(`${ngayTra}T00:00:00Z`) - Date.parse(`${ngayNhan}T00:00:00Z`)) / 86400000);
}

/** Ngày hôm nay + n ngày, dạng 'YYYY-MM-DD' theo giờ máy */
export function dateFromToday(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
