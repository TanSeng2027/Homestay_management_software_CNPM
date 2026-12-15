// Người phụ trách: Lữ Chiến Tấn Sang
// MH01 – Đăng nhập (UC02). Sai thông tin: dòng lỗi đỏ "…Còn n lần thử".
// Bị khóa tạm: hộp cảnh báo vàng. Đăng nhập xong chuyển tới trang theo vai trò (hoặc trang đang mở dở).

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { getApiError, getFieldErrors } from '../../services/api';
import { canOpenPath, getHomePath } from '../../constants/menu';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function MH01LoginPage() {
  const { login, isAuthenticated, user, can } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const notice = location.state && location.state.notice;

  const [form, setForm] = useState({ email: (location.state && location.state.email) || '', matKhau: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null); // { kind: 'error' | 'locked', message }
  const [submitting, setSubmitting] = useState(false);

  // Đã đăng nhập (vừa đăng nhập xong hoặc mở lại trang) -> chuyển trang
  useEffect(() => {
    if (!isAuthenticated) return;
    const fromLoc = location.state && location.state.from;
    const from = fromLoc && fromLoc.pathname;
    // Bấm "Đăng nhập" từ trang chủ khách: nhân viên về trang làm việc theo vai trò, không quay lại trang chủ
    const skip = ['/login', '/register', '/forgot-password'];
    if (user.maVT !== 'KH') skip.push('/');
    // Trang cũ có thể thuộc tài khoản đăng nhập trước đó: chỉ quay lại khi tài khoản này có quyền mở.
    // Giữ cả phần ?… (phòng, ngày, số khách đã chọn ở MH07) để MH08 không quay về mặc định.
    const target = from && !skip.includes(from) && canOpenPath(from, can, user)
      ? `${from}${fromLoc.search || ''}${fromLoc.hash || ''}`
      : getHomePath(user.maVT);
    navigate(target, { replace: true });
  }, [isAuthenticated, user, can, location.state, navigate]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setFieldErrors((fe) => ({ ...fe, [name]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!form.email.trim()) errs.email = 'Vui lòng nhập email';
    else if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Email không đúng định dạng';
    if (!form.matKhau) errs.matKhau = 'Vui lòng nhập mật khẩu';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(form.email.trim(), form.matKhau);
      // useEffect phía trên lo việc chuyển trang
    } catch (err) {
      const apiErr = getApiError(err);
      if (apiErr.code === 'AUTH_ACCOUNT_TEMP_LOCKED') {
        setError({ kind: 'locked', message: apiErr.message });
      } else if (apiErr.code === 'VALIDATION_ERROR') {
        setFieldErrors(getFieldErrors(err));
      } else {
        setError({ kind: 'error', message: apiErr.message });
      }
      setForm((f) => ({ ...f, matKhau: '' }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-hero__overlay">
          <p className="auth-hero__brand">Góc Nhỏ</p>
          <h1 className="auth-hero__title">Chào mừng trở lại Góc Nhỏ</h1>
          <p className="auth-hero__subtitle">Homestay giữa đồi thông Đà Lạt</p>
        </div>
      </section>

      <section className="auth-panel">
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h2 className="auth-card__title">Đăng nhập</h2>

          {notice && <div className="alert alert-success" role="status">{notice}</div>}

          {error && error.kind === 'locked' && (
            <div className="alert alert-warning" role="alert">{error.message}</div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              className={`form-input${fieldErrors.email ? ' is-invalid' : ''}`}
              placeholder="ban@vidu.com"
              value={form.email}
              onChange={onChange}
              autoFocus
            />
            {fieldErrors.email && <p className="form-error">{fieldErrors.email}</p>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="login-password">Mật khẩu</label>
            <div className="input-with-action">
              <input
                id="login-password"
                name="matKhau"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className={`form-input${fieldErrors.matKhau || (error && error.kind === 'error') ? ' is-invalid' : ''}`}
                value={form.matKhau}
                onChange={onChange}
              />
              <button
                type="button"
                className="btn btn-link input-action"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
            {fieldErrors.matKhau && <p className="form-error">{fieldErrors.matKhau}</p>}
            {error && error.kind === 'error' && <p className="form-error" role="alert">{error.message}</p>}
          </div>

          <div className="auth-card__row">
            <Link to="/forgot-password" className="link">Quên mật khẩu?</Link>
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>

          <p className="auth-card__footer">
            Chưa có tài khoản? <Link to="/register" className="link">Đăng ký</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
