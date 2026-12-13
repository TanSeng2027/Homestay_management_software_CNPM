// Người phụ trách: Nguyễn Đức Trọng
// Gọi API UC05 (tìm homestay) và UC06 (chi tiết homestay). Không cần đăng nhập.
import api from './api';

/** Bỏ tham số rỗng để URL gọn: { diaDiem: '', soKhach: 2 } -> { soKhach: 2 } */
function clean(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)),
  );
}

const searchApi = {
  /**
   * @param {{diaDiem?, ngayNhan?, ngayTra?, soKhach?, giaMin?, giaMax?, tienNghi?: string[], soSao?, loaiPhong?,
   *          sapXep?: 'phu_hop'|'gia_tang'|'gia_giam'|'danh_gia', page?, pageSize?}} params
   * @returns {Promise<{ data: object[], meta: {page, pageSize, total, totalPages} }>}
   */
  search: (params = {}) => {
    const p = { ...params };
    if (Array.isArray(p.tienNghi)) p.tienNghi = p.tienNghi.join(',');
    return api.get('/homestays', { params: clean(p) }).then((r) => r.data);
  },

  /** @returns {Promise<object>} chi tiết homestay (đã bỏ lớp { data }) */
  detail: (maHomestay, params = {}) =>
    api.get(`/homestays/${encodeURIComponent(maHomestay)}`, { params: clean(params) }).then((r) => r.data.data),
};

export default searchApi;
