// Người phụ trách: Lữ Chiến Tấn Sang
// MH02 – Đăng ký tài khoản (UC01, BM01). Lỗi hiện dưới từng ô; thành công chuyển về MH01 kèm thông báo.

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authApi from '../../services/authApi';
import paramApi from '../../services/paramApi';
import { getApiError, getFieldErrors } from '../../services/api';
import { passwordStrength } from '../../utils/passwordStrength';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^0\d{9,10}$/;

const FIELDS = [
  { name: 'hoTen', label: 'Họ và tên', type: 'text', autoComplete: 'name', placeholder: 'Nguyễn Văn A' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'ban@vidu.com' },
  { name: 'soDienThoai', label: 'Số điện thoại', type: 'tel', autoComplete: 'tel', placeholder: '0901234567' },
];

export default function MH02RegisterPage() {
  const navigate = useNavigate();
  const [minLength, setMinLength] = useState(8);
  const [form, setForm] = useState({ hoTen: '', email: '', soDienThoai: '', matKhau: '', xacNhanMatKhau: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    paramApi
      .listPublic()
      .then((res) => res.data.TS_TK01 && setMinLength(res.data.TS_TK01))
      .catch(() => {});
  }, []);

  const strength = passwordStrength(form.matKhau, minLength);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (form.hoTen.trim().length < 2) er.hoTen = 'Vui lòng nhập họ và tên';
    if (!EMAIL_RE.test(form.email.trim())) er.email = 'Email không đúng định dạng';
    if (!PHONE_RE.test(form.soDienThoai.trim())) er.soDienThoai = 'Số điện thoại phải có 10–11 chữ số';
    if (form.matKhau.length < minLength) er.matKhau = `Mật khẩu tối thiểu ${minLength} ký tự`;
    if (!form.xacNhanMatKhau) er.xacNhanMatKhau = 'Vui lòng nhập lại mật khẩu';
    else if (form.xacNhanMatKhau !== form.matKhau) er.xacNhanMatKhau = 'Mật khẩu xác nhận không trùng khớp';
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await authApi.register({
        hoTen: form.hoTen.trim(),
        email: form.email.trim(),
        soDienThoai: form.soDienThoai.trim(),
        matKhau: form.matKhau,
        xacNhanMatKhau: form.xacNhanMatKhau,
      });
      navigate('/login', {
        replace: true,
        state: { notice: 'Đăng ký thành công, mời bạn đăng nhập', email: form.email.trim() },
      });
    } catch (err) {
      const fe = getFieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setFormError(getApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-hero__overlay">
          <p className="auth-hero__brand">Góc Nhỏ</p>
          <h1 className="auth-hero__title">Tạo tài khoản Góc Nhỏ</h1>
          <p className="auth-hero__subtitle">Đặt phòng nhanh, theo dõi đơn và nhận ưu đãi</p>
        </div>
      </section>

      <section className="auth-panel">
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h2 className="auth-card__title">Tạo tài khoản Góc Nhỏ</h2>
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}

          {FIELDS.map((f) => (
            <div className="form-field" key={f.name}>
              <label className="form-label" htmlFor={`reg-${f.name}`}>
                {f.label} <span className="required">*</span>
              </label>
              <input
                id={`reg-${f.name}`}
                name={f.name}
                type={f.type}
                autoComplete={f.autoComplete}
                placeholder={f.placeholder}
                className={`form-input${errors[f.name] ? ' is-invalid' : ''}`}
                value={form[f.name]}
                onChange={onChange}
              />
              {errors[f.name] && <p className="form-error">{errors[f.name]}</p>}
            </div>
          ))}

          <div className="form-field">
            <label className="form-label" htmlFor="reg-matKhau">
              Mật khẩu <span className="required">*</span>
            </label>
            <input
              id="reg-matKhau"
              name="matKhau"
              type="password"
              autoComplete="new-password"
              className={`form-input${errors.matKhau ? ' is-invalid' : ''}`}
              value={form.matKhau}
              onChange={onChange}
            />
            <div className="strength-meter" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="strength-meter__bar"
                  style={{ background: strength.score >= i ? strength.color : '#E2E8F0' }}
                />
              ))}
            </div>
            <p className="form-hint">
              Tối thiểu {minLength} ký tự{form.matKhau ? ` · Độ mạnh: ${strength.label}` : ''}
            </p>
            {errors.matKhau && <p className="form-error">{errors.matKhau}</p>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-xacNhan">
              Xác nhận mật khẩu <span className="required">*</span>
            </label>
            <input
              id="reg-xacNhan"
              name="xacNhanMatKhau"
              type="password"
              autoComplete="new-password"
              className={`form-input${errors.xacNhanMatKhau ? ' is-invalid' : ''}`}
              value={form.xacNhanMatKhau}
              onChange={onChange}
            />
            {errors.xacNhanMatKhau && <p className="form-error">{errors.xacNhanMatKhau}</p>}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Đang đăng ký…' : 'Đăng ký'}
          </button>

          <p className="auth-card__footer">
            Đã có tài khoản? <Link to="/login" className="link">Đăng nhập</Link>
          </p>
        </form>
      </section>
    </div>
  );
}
