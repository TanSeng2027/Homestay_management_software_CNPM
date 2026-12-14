// Người phụ trách: Lữ Chiến Tấn Sang
// MH31 – Nhật ký hệ thống. Lọc khoảng ngày, chức năng, hành động, tìm theo người dùng / bản ghi; xuất CSV.
// Bấm một dòng mở drawer "Chi tiết thay đổi" (trước → sau). Chỉ xem, không có nút sửa hay xóa.

import { useCallback, useEffect, useState } from 'react';
import useAuth from '../../hooks/useAuth';
import auditLogApi from '../../services/auditLogApi';
import { getApiError } from '../../services/api';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/admin.css';

const PAGE_SIZE = 20;

const ACTION_OPTIONS = [
  { value: 'DANG_NHAP', label: 'Đăng nhập', color: 'gray' },
  { value: 'DANG_KY', label: 'Đăng ký', color: 'gray' },
  { value: 'THEM', label: 'Thêm', color: 'green' },
  { value: 'SUA', label: 'Sửa', color: 'blue' },
  { value: 'XOA', label: 'Xóa', color: 'red' },
  { value: 'DUYET', label: 'Duyệt', color: 'purple' },
  { value: 'TU_CHOI', label: 'Từ chối', color: 'red' },
  { value: 'KHOA', label: 'Khóa', color: 'red' },
  { value: 'MO_KHOA', label: 'Mở khóa', color: 'green' },
  { value: 'DOI_MAT_KHAU', label: 'Đổi mật khẩu', color: 'blue' },
];
const ACTION_MAP = Object.fromEntries(ACTION_OPTIONS.map((a) => [a.value, a]));

// Tên chức năng để lọc (khớp bảng ChucNang)
const FUNCTION_OPTIONS = [
  ['CN01', 'Quản lý tài khoản'], ['CN02', 'Phân quyền'], ['CN03', 'Cấu hình tham số'], ['CN05', 'Thông tin homestay'],
  ['CN06', 'Phòng'], ['CN07', 'Dịch vụ'], ['CN08', 'Nhân viên & phân ca'], ['CN09', 'Đơn đặt phòng'],
  ['CN10', 'Khách hàng'], ['CN11', 'Nhận & trả phòng'], ['CN12', 'Thanh toán & hóa đơn'], ['CN13', 'Ghi nhận dịch vụ'],
  ['CN14', 'Dọn & kiểm tra phòng'], ['CN15', 'Vật tư'], ['CN16', 'Giao nhận ca'], ['CN17', 'Phê duyệt'],
  ['CN18', 'Giao dịch & đối soát'], ['CN19', 'Báo cáo'], ['CN20', 'Kiểm duyệt homestay'], ['CN21', 'Quản lý đánh giá'],
];

// Tên tiếng Việt của bảng bị tác động (khớp CN_THEO_BANG ở server/src/services/auditLog.service.js)
const TEN_BANG = {
  NguoiDung: 'Tài khoản',
  PhanQuyen: 'Phân quyền',
  ThamSo: 'Tham số',
  Homestay: 'Homestay',
  LoaiPhong: 'Loại phòng',
  Phong: 'Phòng',
  DichVu: 'Dịch vụ',
  NhanVien: 'Nhân viên',
  PhanCa: 'Phân ca',
  DatPhong: 'Đơn đặt phòng',
  KhachHang: 'Khách hàng',
  HoSoLuuTru: 'Hồ sơ lưu trú',
  HoaDon: 'Hóa đơn',
  GiaoDichThanhToan: 'Giao dịch thanh toán',
  SuDungDichVu: 'Dịch vụ đã dùng',
  LichSuDonPhong: 'Dọn phòng',
  VatTu: 'Vật tư',
  GiaoDichVatTu: 'Phiếu nhập/xuất kho',
  GiaoCa: 'Giao ca',
  YeuCauPheDuyet: 'Yêu cầu phê duyệt',
  ThueDoanhThu: 'Báo cáo thuế',
  DanhGia: 'Đánh giá',
};

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatDateTime(value) {
  const d = new Date(value);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function showValue(v) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

function ActionChip({ value }) {
  const a = ACTION_MAP[value] || { label: value, color: 'gray' };
  return <span className={`chip chip-${a.color}`}>{a.label}</span>;
}

function DetailDrawer({ id, onClose }) {
  const [log, setLog] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    auditLogApi
      .detail(id)
      .then((res) => setLog(res.data))
      .catch((err) => setError(getApiError(err).message));
  }, [id]);

  const before = (log && log.giaTriTruoc) || {};
  const after = (log && log.giaTriSau) || {};
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));

  return (
    <div className="drawer-backdrop" onClick={onClose} role="presentation">
      <aside className="drawer" role="dialog" aria-modal="true" aria-labelledby="log-title" onClick={(e) => e.stopPropagation()}>
        <header className="drawer-header">
          <h2 id="log-title" className="drawer-title">Chi tiết thay đổi</h2>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Đóng">✕</button>
        </header>
        <div className="drawer-body">
          {error && <div className="alert alert-error">{error}</div>}
          {!log && !error && <p>Đang tải…</p>}
          {log && (
            <>
              <dl className="detail-list">
                <dt>Thời gian</dt><dd className="font-mono">{formatDateTime(log.thoiGian)}</dd>
                <dt>Người dùng</dt><dd>{log.hoTen || 'Hệ thống'}{log.tenVT ? ` – ${log.tenVT}` : ''}</dd>
                <dt>Chức năng</dt><dd>{log.tenCN || '—'}</dd>
                <dt>Hành động</dt><dd><ActionChip value={log.hanhDong} /></dd>
                <dt>Bản ghi</dt>
                <dd>
                  {log.bang ? `${TEN_BANG[log.bang] || log.bang} · ` : ''}
                  {log.maBanGhi || '—'}
                  {log.tenBanGhi ? ` – ${log.tenBanGhi}` : ''}
                </dd>
                <dt>Địa chỉ IP</dt><dd className="font-mono">{log.diaChiIP || '—'}</dd>
              </dl>

              {keys.length > 0 ? (
                <table className="table">
                  <thead>
                    <tr><th>Trường</th><th>Trước</th><th>Sau</th></tr>
                  </thead>
                  <tbody>
                    {keys.map((k) => (
                      <tr key={k}>
                        <td>{k}</td>
                        <td className="text-muted">{showValue(before[k])}</td>
                        <td><strong>{showValue(after[k])}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-muted">Thao tác này không có dữ liệu thay đổi.</p>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

export default function MH31AuditLogPage() {
  const { can } = useAuth();
  const canExport = can(CN.NHAT_KY, ACTION.XUAT);

  const emptyFilters = { tuNgay: '', denNgay: '', maCN: '', hanhDong: '', q: '' };
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState({ ...emptyFilters, page: 1 });
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditLogApi.list({ ...query, pageSize: PAGE_SIZE });
      setRows(res.data);
      setMeta(res.meta);
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name) => (e) => setFilters((f) => ({ ...f, [name]: e.target.value }));

  const exportCsv = async () => {
    setExporting(true);
    try {
      const params = { ...query };
      delete params.page;
      await auditLogApi.exportCsv(params);
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Tài khoản & phân quyền</span> / <span>Nhật ký hệ thống</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Nhật ký hệ thống</h1>
        {canExport && (
          <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={exporting}>
            {exporting ? 'Đang xuất…' : 'Xuất CSV'}
          </button>
        )}
      </div>

      <form
        className="card toolbar toolbar--grid"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery({ ...filters, page: 1 });
        }}
      >
        <label className="toolbar__field">
          Từ ngày
          <input type="date" className="form-input" value={filters.tuNgay} onChange={setFilter('tuNgay')} />
        </label>
        <label className="toolbar__field">
          Đến ngày
          <input type="date" className="form-input" value={filters.denNgay} onChange={setFilter('denNgay')} />
        </label>
        <label className="toolbar__field">
          Chức năng
        <select className="form-input" value={filters.maCN} onChange={setFilter('maCN')}>
          <option value="">Tất cả chức năng</option>
          {FUNCTION_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        </label>
        <label className="toolbar__field">
          Hành động
        <select className="form-input" value={filters.hanhDong} onChange={setFilter('hanhDong')}>
          <option value="">Tất cả hành động</option>
          {ACTION_OPTIONS.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </select>
        </label>
        <label className="toolbar__field toolbar__wide">
          Tìm kiếm
        <input
          type="search"
          className="form-input"
          placeholder="Tên người dùng hoặc mã bản ghi"
          value={filters.q}
          onChange={setFilter('q')}
        />
        </label>
        <button type="submit" className="btn btn-primary">Lọc</button>
      </form>

      <div className="card">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <table className="table table-dense table-hover">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Người dùng</th>
              <th>Vai trò</th>
              <th>Chức năng</th>
              <th>Hành động</th>
              <th>Bản ghi</th>
              <th>Địa chỉ IP</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="table-empty">Đang tải…</td></tr>}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={7} className="table-empty">Không có bản ghi nhật ký phù hợp</td></tr>
            )}
            {!loading &&
              rows.map((r) => (
                <tr
                  key={r.maNK}
                  className="clickable"
                  tabIndex={0}
                  onClick={() => setOpenId(r.maNK)}
                  onKeyDown={(e) => e.key === 'Enter' && setOpenId(r.maNK)}
                >
                  <td className="font-mono">{formatDateTime(r.thoiGian)}</td>
                  <td>{r.hoTen || 'Hệ thống'}</td>
                  <td>{r.tenVT || '—'}</td>
                  <td>{r.tenCN || '—'}</td>
                  <td><ActionChip value={r.hanhDong} /></td>
                  <td>{r.maBanGhi || '—'}</td>
                  <td className="font-mono">{r.diaChiIP || '—'}</td>
                </tr>
              ))}
          </tbody>
        </table>

        <div className="pagination">
          <span className="pagination__info">Tổng {meta.total} bản ghi</span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={meta.page <= 1}
            onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
          >
            Trước
          </button>
          <span>Trang {meta.page}/{meta.totalPages}</span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={meta.page >= meta.totalPages}
            onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
          >
            Sau
          </button>
        </div>
      </div>

      {openId && <DetailDrawer id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
