// Người phụ trách: Lữ Chiến Tấn Sang
// MH04 – Quản lý tài khoản (UC04). Lọc theo tên/email, vai trò, trạng thái; drawer Thêm/Sửa; khóa/mở khóa.

import { useCallback, useEffect, useState } from 'react';
import useAuth from '../../hooks/useAuth';
import userApi from '../../services/userApi';
import { getApiError, getFieldErrors } from '../../services/api';
import { CN, ACTION, ROLE, ROLE_OPTIONS } from '../../constants/permissions';

// Không tạo hay nâng tài khoản lên Quản trị viên trên giao diện (server cũng chặn); quản trị viên chỉ thêm trong CSDL
const ASSIGNABLE_ROLES = ROLE_OPTIONS.filter((r) => r.value !== ROLE.QUAN_TRI);
import '../../styles/admin.css';

const PAGE_SIZE = 10;
const EMPTY_FORM = { hoTen: '', email: '', soDienThoai: '', maVT: 'LT', matKhau: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^0\d{9,10}$/;

function pad(n) {
  return String(n).padStart(2, '0');
}

function formatDateTime(value) {
  if (!value) return 'Chưa đăng nhập';
  const d = new Date(value);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function initials(name = '') {
  return name.trim().split(/\s+/).pop().charAt(0).toUpperCase() || '?';
}

// ---------------------------------------------------------------------------
// Drawer Thêm / Sửa tài khoản
// ---------------------------------------------------------------------------
function UserDrawer({ editing, onClose, onSaved }) {
  const isEdit = Boolean(editing);
  // Sửa hồ sơ quản trị viên (của chính mình): giữ nguyên vai trò, không đổi được
  const isAdmin = isEdit && editing.maVT === ROLE.QUAN_TRI;
  const [form, setForm] = useState(
    isEdit
      ? { hoTen: editing.hoTen, email: editing.email, soDienThoai: editing.soDienThoai || '', maVT: editing.maVT, matKhau: '' }
      : EMPTY_FORM,
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const er = {};
    if (form.hoTen.trim().length < 2) er.hoTen = 'Vui lòng nhập họ và tên';
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Email không đúng định dạng';
    if (!PHONE_RE.test(form.soDienThoai.trim())) er.soDienThoai = 'Số điện thoại phải có 10–11 chữ số';
    if (!form.maVT) er.maVT = 'Vui lòng chọn vai trò';
    setErrors(er);
    if (Object.keys(er).length) return;

    const body = {
      hoTen: form.hoTen.trim(),
      email: form.email.trim(),
      soDienThoai: form.soDienThoai.trim(),
      maVT: form.maVT,
    };
    if (!isEdit && form.matKhau) body.matKhau = form.matKhau;

    setSaving(true);
    try {
      const res = isEdit ? await userApi.update(editing.maND, body) : await userApi.create(body);
      onSaved(res.data, res.message);
    } catch (err) {
      const fe = getFieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setFormError(getApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose} role="presentation">
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-drawer-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="drawer-header">
          <h2 id="user-drawer-title" className="drawer-title">{isEdit ? 'Sửa tài khoản' : 'Thêm tài khoản'}</h2>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Đóng">✕</button>
        </header>

        <form className="drawer-body" onSubmit={onSubmit} noValidate>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}

          {[
            { name: 'hoTen', label: 'Họ tên', type: 'text' },
            { name: 'email', label: 'Email', type: 'email' },
            { name: 'soDienThoai', label: 'SĐT', type: 'tel' },
          ].map((f) => (
            <div className="form-field" key={f.name}>
              <label className="form-label" htmlFor={`ud-${f.name}`}>
                {f.label} <span className="required">*</span>
              </label>
              <input
                id={`ud-${f.name}`}
                name={f.name}
                type={f.type}
                className={`form-input${errors[f.name] ? ' is-invalid' : ''}`}
                value={form[f.name]}
                onChange={onChange}
              />
              {errors[f.name] && <p className="form-error">{errors[f.name]}</p>}
            </div>
          ))}

          <div className="form-field">
            <label className="form-label" htmlFor="ud-maVT">Vai trò <span className="required">*</span></label>
            <select
              id="ud-maVT"
              name="maVT"
              className={`form-input${errors.maVT ? ' is-invalid' : ''}`}
              value={form.maVT}
              onChange={onChange}
              disabled={isAdmin}
            >
              {(isAdmin ? ROLE_OPTIONS : ASSIGNABLE_ROLES).map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            {errors.maVT && <p className="form-error">{errors.maVT}</p>}
            {isAdmin && <p className="form-hint">Vai trò Quản trị viên không đổi được.</p>}
            {!isEdit && <p className="form-hint">Không tạo tài khoản Quản trị viên tại đây.</p>}
            {form.maVT !== 'KH' && !isAdmin && (
              <p className="form-hint">Hồ sơ nhân viên (ca trực, chấm công) liên kết ở màn Nhân viên & phân ca.</p>
            )}
          </div>

          {!isEdit && (
            <div className="form-field">
              <label className="form-label" htmlFor="ud-matKhau">Mật khẩu ban đầu</label>
              <input
                id="ud-matKhau"
                name="matKhau"
                type="password"
                autoComplete="new-password"
                className={`form-input${errors.matKhau ? ' is-invalid' : ''}`}
                value={form.matKhau}
                onChange={onChange}
              />
              <p className="form-hint">Để trống để hệ thống sinh mật khẩu tạm.</p>
              {errors.matKhau && <p className="form-error">{errors.matKhau}</p>}
            </div>
          )}

          <footer className="drawer-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu'}</button>
          </footer>
        </form>
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Hộp thoại khóa tài khoản
// ---------------------------------------------------------------------------
function LockDialog({ target, onClose, onDone }) {
  const [lyDo, setLyDo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const confirm = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await userApi.lock(target.maND, lyDo.trim());
      onDone(res.message);
    } catch (err) {
      setError(getApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="lock-title">
        <h2 id="lock-title" className="modal-title">Khóa tài khoản?</h2>
        <p>
          Tài khoản <strong>{target.hoTen}</strong> ({target.email}) sẽ không đăng nhập được cho tới khi được mở khóa.
        </p>
        <div className="form-field">
          <label className="form-label" htmlFor="lock-reason">Lý do khóa</label>
          <input id="lock-reason" className="form-input" value={lyDo} onChange={(e) => setLyDo(e.target.value)} />
        </div>
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Hủy</button>
          <button type="button" className="btn btn-danger" onClick={confirm} disabled={saving}>
            {saving ? 'Đang khóa…' : 'Khóa tài khoản'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Trang chính
// ---------------------------------------------------------------------------
export default function MH04UserPage() {
  const { can, user: me } = useAuth();
  const canCreate = can(CN.TAI_KHOAN, ACTION.THEM);
  const canEdit = can(CN.TAI_KHOAN, ACTION.SUA);

  const [filters, setFilters] = useState({ q: '', maVT: '', trangThai: '' });
  const [query, setQuery] = useState({ q: '', maVT: '', trangThai: '', page: 1 });
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null); // { kind, text }
  const [drawer, setDrawer] = useState(null); // null | { editing: user | null }
  const [locking, setLocking] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.list({ ...query, pageSize: PAGE_SIZE });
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

  const applyFilters = (e) => {
    e.preventDefault();
    setQuery({ ...filters, page: 1 });
  };

  const onSaved = (saved, message) => {
    setDrawer(null);
    setNotice({
      kind: 'success',
      text: saved && saved.matKhauTam
        ? `Đã tạo tài khoản ${saved.email}. Mật khẩu tạm: ${saved.matKhauTam} (chỉ hiện một lần, hãy gửi cho người dùng)`
        : message || 'Đã lưu',
    });
    load();
  };

  const unlock = async (u) => {
    try {
      const res = await userApi.unlock(u.maND);
      setNotice({ kind: 'success', text: res.message });
      load();
    } catch (err) {
      setNotice({ kind: 'error', text: getApiError(err).message });
    }
  };

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <span>Tài khoản & phân quyền</span> / <span>Tài khoản</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Quản lý tài khoản</h1>
        {canCreate && (
          <button type="button" className="btn btn-primary" onClick={() => setDrawer({ editing: null })}>
            + Thêm tài khoản
          </button>
        )}
      </div>

      {notice && (
        <div className={`alert alert-${notice.kind}`} role="status">
          {notice.text}
          <button type="button" className="btn btn-link" onClick={() => setNotice(null)} aria-label="Đóng thông báo">✕</button>
        </div>
      )}

      <form className="card toolbar" onSubmit={applyFilters}>
        <input
          className="form-input toolbar__search"
          type="search"
          placeholder="Tìm theo tên, email hoặc SĐT"
          value={filters.q}
          onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          aria-label="Tìm tài khoản"
        />
        <select
          className="form-input"
          value={filters.maVT}
          onChange={(e) => setFilters((f) => ({ ...f, maVT: e.target.value }))}
          aria-label="Lọc vai trò"
        >
          <option value="">Tất cả vai trò</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
        <select
          className="form-input"
          value={filters.trangThai}
          onChange={(e) => setFilters((f) => ({ ...f, trangThai: e.target.value }))}
          aria-label="Lọc trạng thái"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="HOAT_DONG">Hoạt động</option>
          <option value="DA_KHOA">Đã khóa</option>
        </select>
        <button type="submit" className="btn btn-secondary">Lọc</button>
      </form>

      <div className="card">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Email</th>
              <th>SĐT</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Lần đăng nhập cuối</th>
              <th className="text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={7} className="table-empty">Đang tải…</td></tr>
            )}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={7} className="table-empty">Không có tài khoản phù hợp bộ lọc</td></tr>
            )}
            {!loading &&
              rows.map((u) => (
                <tr key={u.maND}>
                  <td>
                    <span className="user-cell">
                      <span className="avatar avatar-sm" aria-hidden="true">{initials(u.hoTen)}</span>
                      <span className="user-cell__name">{u.hoTen}</span>
                    </span>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.soDienThoai}</td>
                  <td><span className="chip">{u.tenVT}</span></td>
                  <td>
                    <span className={`badge ${u.trangThai === 'HOAT_DONG' ? 'badge-green' : 'badge-gray'}`}>
                      {u.trangThai === 'HOAT_DONG' ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="nowrap">{formatDateTime(u.lanDangNhapCuoi)}</td>
                  <td className="text-right table-actions">
                    {/* Tài khoản quản trị viên khác được bảo vệ: không sửa, khóa, mở khóa (server cũng chặn) */}
                    {canEdit && u.maVT === ROLE.QUAN_TRI && u.maND !== me.maND && (
                      <span className="muted" title="Quản trị viên không sửa, khóa được tài khoản của nhau">Được bảo vệ</span>
                    )}
                    {canEdit && !(u.maVT === ROLE.QUAN_TRI && u.maND !== me.maND) && (
                      <>
                        <button type="button" className="btn btn-link" onClick={() => setDrawer({ editing: u })}>
                          Sửa
                        </button>
                        {u.maND !== me.maND && (u.trangThai === 'HOAT_DONG' ? (
                          <button type="button" className="btn btn-link text-danger" onClick={() => setLocking(u)}>
                            Khóa
                          </button>
                        ) : (
                          <button type="button" className="btn btn-link" onClick={() => unlock(u)}>
                            Mở khóa
                          </button>
                        ))}
                      </>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        </div>

        <div className="pagination">
          <span className="pagination__info">Tổng {meta.total} tài khoản</span>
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

      {drawer && <UserDrawer editing={drawer.editing} onClose={() => setDrawer(null)} onSaved={onSaved} />}
      {locking && (
        <LockDialog
          target={locking}
          onClose={() => setLocking(null)}
          onDone={(message) => {
            setLocking(null);
            setNotice({ kind: 'success', text: message });
            load();
          }}
        />
      )}
    </div>
  );
}
