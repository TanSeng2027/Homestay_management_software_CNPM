// Người phụ trách: Lữ Chiến Tấn Sang
// MH32 – Quên mật khẩu và đặt lại mật khẩu: 4 bước
//   1. Nhập email -> 2. Nhập mã 6 số (đếm ngược gửi lại) -> 3. Mật khẩu mới -> 4. Thành công

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authApi from '../../services/authApi';
import paramApi from '../../services/paramApi';
import { getApiError, getFieldErrors } from '../../services/api';
import { passwordStrength } from '../../utils/passwordStrength';

const STEP = { EMAIL: 1, CODE: 2, NEW_PASSWORD: 3, DONE: 4 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatCountdown(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export default function MH32ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(STEP.EMAIL);
  const [email, setEmail] = useState('');
  const [emailAn, setEmailAn] = useState('');
  const [devCode, setDevCode] = useState('');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [resendIn, setResendIn] = useState(0);
  const [resetToken, setResetToken] = useState('');
  const [pw, setPw] = useState({ matKhauMoi: '', xacNhanMatKhau: '' });
  const [minLength, setMinLength] = useState(8);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const digitRefs = useRef([]);

  useEffect(() => {
    paramApi
      .listPublic()
      .then((res) => res.data.TS_TK01 && setMinLength(res.data.TS_TK01))
      .catch(() => {});
  }, []);

  // Đếm ngược "Gửi lại sau 00:45"
  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const resetMessages = () => {
    setError('');
    setFieldErrors({});
  };

  // ---------- Bước 1: gửi mã ----------
  const sendCode = async (e) => {
    if (e) e.preventDefault();
    resetMessages();
    if (!EMAIL_RE.test(email.trim())) {
      setFieldErrors({ email: 'Email không đúng định dạng' });
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setEmailAn(res.data.emailAn);
      setResendIn(res.data.guiLaiSauGiay || 45);
      setDevCode(import.meta.env.DEV && res.data.maXacNhanDev ? res.data.maXacNhanDev : '');
      setDigits(['', '', '', '', '', '']);
      setStep(STEP.CODE);
      setTimeout(() => digitRefs.current[0] && digitRefs.current[0].focus(), 0);
    } catch (err) {
      const fe = getFieldErrors(err);
      if (Object.keys(fe).length) setFieldErrors(fe);
      else setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  // ---------- Bước 2: nhập mã ----------
  const setDigit = (index, value) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length > 1) {
      // Dán cả mã 6 số
      const next = clean.slice(0, 6).split('');
      setDigits([...next, ...Array(6 - next.length).fill('')]);
      const focusAt = Math.min(next.length, 5);
      digitRefs.current[focusAt] && digitRefs.current[focusAt].focus();
      return;
    }
    setDigits((d) => d.map((v, i) => (i === index ? clean : v)));
    if (clean && index < 5) digitRefs.current[index + 1].focus();
  };

  const onDigitKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      digitRefs.current[index - 1].focus();
    }
  };

  const verifyCode = async (e) => {
    e.preventDefault();
    resetMessages();
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.verifyResetCode(email.trim(), code);
      setResetToken(res.data.resetToken);
      setStep(STEP.NEW_PASSWORD);
    } catch (err) {
      setError(getApiError(err).message);
      setDigits(['', '', '', '', '', '']);
      digitRefs.current[0] && digitRefs.current[0].focus();
    } finally {
      setLoading(false);
    }
  };

  // ---------- Bước 3: mật khẩu mới ----------
  const strength = passwordStrength(pw.matKhauMoi, minLength);

  const savePassword = async (e) => {
    e.preventDefault();
    resetMessages();
    const fe = {};
    if (pw.matKhauMoi.length < minLength) fe.matKhauMoi = `Mật khẩu tối thiểu ${minLength} ký tự`;
    if (pw.xacNhanMatKhau !== pw.matKhauMoi) fe.xacNhanMatKhau = 'Mật khẩu nhập lại không trùng khớp';
    if (Object.keys(fe).length) {
      setFieldErrors(fe);
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ resetToken, ...pw });
      setStep(STEP.DONE);
    } catch (err) {
      const errs = getFieldErrors(err);
      if (Object.keys(errs).length) setFieldErrors(errs);
      else setError(getApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-hidden="true">
        <div className="auth-hero__overlay">
          <p className="auth-hero__brand">Góc Nhỏ</p>
          <h1 className="auth-hero__title">Lấy lại mật khẩu</h1>
          <p className="auth-hero__subtitle">Chỉ mất một phút để quay lại với Góc Nhỏ</p>
        </div>
      </section>

      <section className="auth-panel">
        <div className="card auth-card">
          {error && <div className="alert alert-error" role="alert">{error}</div>}

          {step === STEP.EMAIL && (
            <form onSubmit={sendCode} noValidate>
              <h2 className="auth-card__title">Quên mật khẩu?</h2>
              <p className="text-muted">Nhập email đã đăng ký, chúng tôi sẽ gửi mã xác nhận gồm 6 chữ số.</p>
              <div className="form-field">
                <label className="form-label" htmlFor="fp-email">
                  Email <span className="required">*</span>
                </label>
                <input
                  id="fp-email"
                  type="email"
                  className={`form-input${fieldErrors.email ? ' is-invalid' : ''}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  autoFocus
                />
                {fieldErrors.email && <p className="form-error">{fieldErrors.email}</p>}
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? 'Đang gửi…' : 'Gửi mã xác nhận'}
              </button>
              <p className="auth-card__footer">
                <Link to="/login" className="link">Quay lại đăng nhập</Link>
              </p>
            </form>
          )}

          {step === STEP.CODE && (
            <form onSubmit={verifyCode} noValidate>
              <h2 className="auth-card__title">Nhập mã xác nhận</h2>
              <p className="text-muted">Đã gửi mã tới {emailAn}</p>
              {devCode && <p className="form-hint">Chế độ phát triển – mã: {devCode}</p>}
              <div className="otp-inputs" role="group" aria-label="Mã xác nhận 6 chữ số">
                {digits.map((d, i) => (
                  <input
                    // eslint-disable-next-line react/no-array-index-key
                    key={i}
                    ref={(el) => {
                      digitRefs.current[i] = el;
                    }}
                    className="form-input otp-input"
                    inputMode="numeric"
                    maxLength={6}
                    value={d}
                    aria-label={`Chữ số ${i + 1}`}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => onDigitKeyDown(i, e)}
                  />
                ))}
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? 'Đang kiểm tra…' : 'Xác nhận'}
              </button>
              <p className="auth-card__footer">
                {resendIn > 0 ? (
                  <span className="text-muted">Gửi lại sau {formatCountdown(resendIn)}</span>
                ) : (
                  <button type="button" className="btn btn-link" onClick={() => sendCode()} disabled={loading}>
                    Gửi lại mã
                  </button>
                )}
              </p>
            </form>
          )}

          {step === STEP.NEW_PASSWORD && (
            <form onSubmit={savePassword} noValidate>
              <h2 className="auth-card__title">Đặt mật khẩu mới</h2>
              <div className="form-field">
                <label className="form-label" htmlFor="fp-new">
                  Mật khẩu mới <span className="required">*</span>
                </label>
                <input
                  id="fp-new"
                  type="password"
                  autoComplete="new-password"
                  className={`form-input${fieldErrors.matKhauMoi ? ' is-invalid' : ''}`}
                  value={pw.matKhauMoi}
                  onChange={(e) => setPw((p) => ({ ...p, matKhauMoi: e.target.value }))}
                  autoFocus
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
                  Tối thiểu {minLength} ký tự{pw.matKhauMoi ? ` · Độ mạnh: ${strength.label}` : ''}
                </p>
                {fieldErrors.matKhauMoi && <p className="form-error">{fieldErrors.matKhauMoi}</p>}
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="fp-confirm">
                  Nhập lại <span className="required">*</span>
                </label>
                <input
                  id="fp-confirm"
                  type="password"
                  autoComplete="new-password"
                  className={`form-input${fieldErrors.xacNhanMatKhau ? ' is-invalid' : ''}`}
                  value={pw.xacNhanMatKhau}
                  onChange={(e) => setPw((p) => ({ ...p, xacNhanMatKhau: e.target.value }))}
                />
                {fieldErrors.xacNhanMatKhau && <p className="form-error">{fieldErrors.xacNhanMatKhau}</p>}
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
              </button>
            </form>
          )}

          {step === STEP.DONE && (
            <div className="auth-success">
              <div className="auth-success__icon" aria-hidden="true">✓</div>
              <h2 className="auth-card__title">Mật khẩu đã được đổi</h2>
              <p className="text-muted">Bạn có thể đăng nhập bằng mật khẩu mới.</p>
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => navigate('/login', { replace: true, state: { email: email.trim() } })}
              >
                Đăng nhập ngay
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
