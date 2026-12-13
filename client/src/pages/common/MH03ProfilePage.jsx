// Người phụ trách: Lữ Chiến Tấn Sang
// MH03 – Hồ sơ cá nhân (UC03). Menu trái: Thông tin cá nhân / Đổi mật khẩu / Đơn của tôi.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import userApi from '../../services/userApi';
import paramApi from '../../services/paramApi';
import { getApiError, getFieldErrors } from '../../services/api';
import { passwordStrength } from '../../utils/passwordStrength';
import { PATHS } from '../../constants/paths';

const TAB = { INFO: 'info', PASSWORD: 'password' };
const PHONE_RE = /^0\d{9,10}$/;

function InfoTab({ user, onSaved }) {
  const [form, setForm] = useState({ hoTen: user.hoTen || '', soDienThoai: user.soDienThoai || '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // { kind, text }
  const [saving, setSaving] = useState(false);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    const er = {};
    if (form.hoTen.trim().length < 2) er.hoTen = 'Vui lòng nhập họ và tên';
    if (!PHONE_RE.test(form.soDienThoai.trim())) er.soDienThoai = 'Số điện thoại phải có 10–11 chữ số';
    setErrors(er);
    if (Object.keys(er).length) return;

    setSaving(true);
    try {
      const res = await userApi.updateMe({ hoTen: form.hoTen.trim(), soDienThoai: form.soDienThoai.trim() });
      onSaved(res.data.user);
      setMessage({ kind: 'success', text: 'Đã lưu thay đổi' });
    } catch (err) {
      const fe = getFieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setMessage({ kind: 'error', text: getApiError(err).message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <h2 className="card-title">Thông tin cá nhân</h2>
      {message && <div className={`alert alert-${message.kind}`} role="status">{message.text}</div>}

      <div className="profile-avatar" aria-hidden="true">
        {(user.hoTen || '?').trim().split(/\s+/).pop().charAt(0).toUpperCase()}
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="pf-hoTen">Họ và tên <span className="required">*</span></label>
        <input
          id="pf-hoTen"
          name="hoTen"
          className={`form-input${errors.hoTen ? ' is-invalid' : ''}`}
          value={form.hoTen}
          onChange={onChange}
        />
        {errors.hoTen && <p className="form-error">{errors.hoTen}</p>}
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="pf-email">Email</label>
        <input id="pf-email" className="form-input" value={user.email} readOnly disabled />
        <p className="form-hint">Email dùng để đăng nhập, không thể thay đổi.</p>
      </div>

      <div className="form-field">
        <label className="form-label" htmlFor="pf-sdt">Số điện thoại <span className="required">*</span></label>
        <input
          id="pf-sdt"
          name="soDienThoai"
          type="tel"
          className={`form-input${errors.soDienThoai ? ' is-invalid' : ''}`}
          value={form.soDienThoai}
          onChange={onChange}
        />
        {errors.soDienThoai && <p className="form-error">{errors.soDienThoai}</p>}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
        </button>
      </div>
    </form>
  );
}

function PasswordTab() {
  const empty = { matKhauHienTai: '', matKhauMoi: '', xacNhanMatKhau: '' };
  const [form, setForm] = useState(empty);
  const [minLength, setMinLength] = useState(8);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    paramApi
      .listPublic()
      .then((res) => res.data.TS_TK01 && setMinLength(res.data.TS_TK01))
      .catch(() => {});
  }, []);

  const strength = passwordStrength(form.matKhauMoi, minLength);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    const er = {};
    if (!form.matKhauHienTai) er.matKhauHienTai = 'Vui lòng nhập mật khẩu hiện tại';
    if (form.matKhauMoi.length < minLength) er.matKhauMoi = `Mật khẩu tối thiểu ${minLength} ký tự`;
    if (form.xacNhanMatKhau !== form.matKhauMoi) er.xacNhanMatKhau = 'Mật khẩu nhập lại không trùng khớp';
    setErrors(er);
    if (Object.keys(er).length) return;

    setSaving(true);
    try {
      await userApi.changePassword(form);
      setForm(empty);
      setMessage({ kind: 'success', text: 'Đổi mật khẩu thành công' });
    } catch (err) {
      const fe = getFieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else setMessage({ kind: 'error', text: getApiError(err).message });
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { name: 'matKhauHienTai', label: 'Mật khẩu hiện tại', autoComplete: 'current-password' },
    { name: 'matKhauMoi', label: 'Mật khẩu mới', autoComplete: 'new-password' },
    { name: 'xacNhanMatKhau', label: 'Nhập lại mật khẩu mới', autoComplete: 'new-password' },
  ];

  return (
    <form className="card" onSubmit={onSubmit} noValidate>
      <h2 className="card-title">Đổi mật khẩu</h2>
      {message && <div className={`alert alert-${message.kind}`} role="status">{message.text}</div>}

      {fields.map((f) => (
        <div className="form-field" key={f.name}>
          <label className="form-label" htmlFor={`pw-${f.name}`}>
            {f.label} <span className="required">*</span>
          </label>
          <input
            id={`pw-${f.name}`}
            name={f.name}
            type="password"
            autoComplete={f.autoComplete}
            className={`form-input${errors[f.name] ? ' is-invalid' : ''}`}
            value={form[f.name]}
            onChange={onChange}
          />
          {f.name === 'matKhauMoi' && (
            <>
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
                Tối thiểu {minLength} ký tự{form.matKhauMoi ? ` · Độ mạnh: ${strength.label}` : ''}
              </p>
            </>
          )}
          {errors[f.name] && <p className="form-error">{errors[f.name]}</p>}
        </div>
      ))}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Đang đổi…' : 'Đổi mật khẩu'}
        </button>
      </div>
    </form>
  );
}

export default function MH03ProfilePage() {
  const { user, updateUser, isStaff } = useAuth();
  const [tab, setTab] = useState(TAB.INFO);

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Trang chủ</Link> / <span>Hồ sơ cá nhân</span>
      </nav>
      <div className="page-header">
        <h1 className="page-title">Hồ sơ cá nhân</h1>
      </div>

      <div className="profile-layout">
        <aside className="card profile-menu" aria-label="Mục hồ sơ">
          <button
            type="button"
            className={`profile-menu__item${tab === TAB.INFO ? ' active' : ''}`}
            onClick={() => setTab(TAB.INFO)}
          >
            Thông tin cá nhân
          </button>
          <button
            type="button"
            className={`profile-menu__item${tab === TAB.PASSWORD ? ' active' : ''}`}
            onClick={() => setTab(TAB.PASSWORD)}
          >
            Đổi mật khẩu
          </button>
          {!isStaff && (
            <Link to={PATHS.MY_BOOKINGS} className="profile-menu__item">
              Đơn của tôi
            </Link>
          )}
        </aside>

        <section className="profile-content">
          {tab === TAB.INFO ? <InfoTab key={user.maND} user={user} onSaved={updateUser} /> : <PasswordTab />}
        </section>
      </div>
    </div>
  );
}
