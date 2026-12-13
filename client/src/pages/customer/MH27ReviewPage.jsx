// Người phụ trách: Nguyễn Đức Trọng
// MH27 – Đánh giá kỳ lưu trú (UC24, phiếu BM05). Đường dẫn: /reviews/new/:maDP (cần đăng nhập).
// Trạng thái: đang tải | lỗi/không tìm thấy | không được đánh giá (quá 14 ngày, chưa hoàn tất, đã đánh giá)
//             | phiếu đánh giá | gửi thành công.
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarClock, CheckCircle2, Star } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import reviewApi from '../../services/reviewApi';
import { errorCode, errorMessage } from '../../constants/errorMessages';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import HomestayImage from '../../components/homestay/HomestayImage';
import Breadcrumb from '../../components/Breadcrumb';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import Skeleton from '../../components/Skeleton';
import { toast } from '../../components/Toast';

const STAR_TEXT = { 1: 'Rất không hài lòng', 2: 'Không hài lòng', 3: 'Bình thường', 4: 'Hài lòng', 5: 'Rất hài lòng' };
const LEVEL_CLASS = { HAI_LONG: '', BINH_THUONG: 'lv-mid', KHONG_HAI_LONG: 'lv-bad' };
const MY_BOOKINGS = '/don-cua-toi'; // PATHS.MY_BOOKINGS

function StateBox({ tone = 'ok', icon: Icon, title, text, children }) {
  return (
    <Card className="rv-state">
      <span className={`rv-state__icon rv-state__icon--${tone}`}><Icon size={30} aria-hidden /></span>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
      <div className="rv-state__actions">{children}</div>
    </Card>
  );
}

export default function MH27ReviewPage() {
  const { maDP } = useParams();
  const { data, loading, error, reload } = useFetch(
    () => Promise.all([reviewApi.eligibility(maDP), reviewApi.criteria()]).then(([elig, crit]) => ({ elig, crit })),
    [maDP],
  );

  const [soSao, setSoSao] = useState(0);
  const [hoverSao, setHoverSao] = useState(0);
  const [mucDo, setMucDo] = useState({});
  const [yKien, setYKien] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const [serverError, setServerError] = useState('');

  const crumbs = [{ label: 'Đơn của tôi', to: MY_BOOKINGS }, { label: `Đánh giá đơn ${maDP}` }];

  if (loading) {
    return (
      <div className="rv-page">
        <Breadcrumb items={crumbs} />
        <Card><Skeleton rows={8} /></Card>
      </div>
    );
  }

  if (error) {
    const notFound = errorCode(error) === 'REVIEW_BOOKING_NOT_FOUND';
    return (
      <div className="rv-page">
        <Breadcrumb items={crumbs} />
        <EmptyState
          title={notFound ? 'Không tìm thấy đơn đặt phòng' : 'Không tải được thông tin đơn'}
          description={errorMessage(error)}
          action={
            notFound ? (
              <Link to={MY_BOOKINGS} className="btn btn-primary">Về Đơn của tôi</Link>
            ) : (
              <button type="button" className="btn btn-primary" onClick={reload}>Thử lại</button>
            )
          }
        />
      </div>
    );
  }

  const { elig, crit } = data;
  const don = elig.don;
  const maxLen = crit.soKyTuToiDa;

  if (done) {
    return (
      <div className="rv-page">
        <Breadcrumb items={crumbs} />
        <StateBox icon={CheckCircle2} title="Cảm ơn bạn đã đánh giá!" text={`Đánh giá ${done.maDG} cho ${don.tenHomestay} đã được ghi nhận và hiển thị cho khách khác.`}>
          <Link to={`/homestays/${don.maHomestay}#danh-gia`} className="btn btn-primary">Xem đánh giá</Link>
          <Link to={MY_BOOKINGS} className="btn btn-secondary">Về Đơn của tôi</Link>
        </StateBox>
      </div>
    );
  }

  if (!elig.duocDanhGia) {
    const reasons = {
      EXPIRED: {
        title: 'Đã hết hạn đánh giá',
        text: `Đã quá ${elig.soNgayHan} ngày kể từ ngày trả phòng (hạn đến ${formatDate(elig.hanDanhGia)}), không thể gửi đánh giá.`,
      },
      NOT_COMPLETED: {
        title: 'Chưa thể đánh giá',
        text: 'Bạn chỉ đánh giá được sau khi đã trả phòng và đơn ở trạng thái Hoàn tất.',
      },
      ALREADY_REVIEWED: {
        title: 'Bạn đã đánh giá đơn này',
        text: elig.danhGia ? `Đánh giá ${elig.danhGia.maDG} gửi ngày ${formatDate(elig.danhGia.ngayGui)}. Mỗi đơn chỉ đánh giá một lần.` : 'Mỗi đơn chỉ đánh giá một lần.',
      },
    };
    const r = reasons[elig.lyDo] || reasons.NOT_COMPLETED;
    return (
      <div className="rv-page">
        <Breadcrumb items={crumbs} />
        <StateBox tone={elig.lyDo === 'ALREADY_REVIEWED' ? 'ok' : 'warn'} icon={elig.lyDo === 'ALREADY_REVIEWED' ? CheckCircle2 : CalendarClock} title={r.title} text={r.text}>
          <Link to={MY_BOOKINGS} className="btn btn-primary">Về Đơn của tôi</Link>
          <Link to={`/homestays/${don.maHomestay}`} className="btn btn-secondary">Xem homestay</Link>
        </StateBox>
      </div>
    );
  }

  const missing = crit.tieuChi.filter((tc) => !mucDo[tc.maTieuChi]);
  const tooLong = yKien.trim().length > maxLen;
  const shownSao = hoverSao || soSao;

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError('');
    if (!soSao || missing.length || tooLong) {
      toast.error(!soSao ? 'Vui lòng chọn số sao' : missing.length ? 'Vui lòng chọn mức hài lòng cho đủ các tiêu chí' : `Ý kiến tối đa ${maxLen} ký tự`);
      return;
    }
    setSending(true);
    try {
      const res = await reviewApi.create({
        maDP,
        soSao,
        yKien: yKien.trim(),
        chiTiet: crit.tieuChi.map((tc) => ({ maTieuChi: tc.maTieuChi, maMucDo: mucDo[tc.maTieuChi] })),
      });
      setDone(res.data);
      toast.success(res.message || 'Cảm ơn bạn đã đánh giá!');
    } catch (err) {
      const code = errorCode(err);
      if (code === 'REVIEW_ALREADY_EXISTS' || code === 'REVIEW_EXPIRED' || code === 'REVIEW_NOT_ALLOWED') {
        toast.error(errorMessage(err));
        reload();
      } else {
        setServerError(errorMessage(err));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rv-page">
      <Breadcrumb items={crumbs} />
      <h1>Đánh giá kỳ lưu trú của bạn</h1>

      <Card className="rv-booking">
        <div className="rv-booking__img">
          <HomestayImage src={don.anhBia} seed={don.maHomestay} alt="" />
        </div>
        <div>
          <h2>{don.tenHomestay}</h2>
          <span className="form-hint">Đơn {don.maDP} · Phòng {don.soPhong} – {don.tenLoaiPhong}</span>
          <dl>
            <dt>Nhận phòng</dt>
            <dt>Trả phòng</dt>
            <dt>Tiền phòng</dt>
            <dd>{formatDate(don.ngayNhan)}</dd>
            <dd>{formatDate(don.ngayTra)} ({don.soDem} đêm)</dd>
            <dd>{formatMoney(don.tongTienPhong)}</dd>
          </dl>
          <p className="form-hint" style={{ marginTop: 8 }}>Hạn gửi đánh giá: {formatDate(elig.hanDanhGia)}</p>
        </div>
      </Card>

      <Card className="rv-form">
        <form onSubmit={submit} noValidate style={{ display: 'contents' }}>
          <div className="rv-block">
            <h3 id="rv-stars-label">Bạn chấm mấy sao? <span className="form-error" aria-hidden>*</span></h3>
            <div className="rv-stars">
              <div className="rv-stars__buttons" role="radiogroup" aria-labelledby="rv-stars-label" onMouseLeave={() => setHoverSao(0)}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={soSao === s}
                    aria-label={`${s} sao – ${STAR_TEXT[s]}`}
                    className={`rv-star${s <= shownSao ? ' is-on' : ''}`}
                    onMouseEnter={() => setHoverSao(s)}
                    onClick={() => setSoSao(s)}
                  >
                    <Star size={40} fill={s <= shownSao ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
              <span className="rv-stars__text" aria-live="polite">{shownSao ? STAR_TEXT[shownSao] : ''}</span>
            </div>
            {submitted && !soSao && <p className="form-error">Vui lòng chọn số sao</p>}
          </div>

          <div className="rv-block">
            <h3>Mức độ hài lòng theo tiêu chí <span className="form-error" aria-hidden>*</span></h3>
            <table className="rv-criteria">
              <tbody>
                {crit.tieuChi.map((tc) => (
                  <tr key={tc.maTieuChi} className={submitted && !mucDo[tc.maTieuChi] ? 'is-missing' : ''}>
                    <th scope="row" id={`tc-${tc.maTieuChi}`}>{tc.tenTieuChi}</th>
                    <td>
                      <div className="segmented" role="radiogroup" aria-labelledby={`tc-${tc.maTieuChi}`}>
                        {crit.mucDo.map((md) => {
                          const on = mucDo[tc.maTieuChi] === md.maMucDo;
                          return (
                            <button
                              key={md.maMucDo}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              className={on ? `active ${LEVEL_CLASS[md.maMucDo] || ''}` : ''}
                              onClick={() => setMucDo((m) => ({ ...m, [tc.maTieuChi]: md.maMucDo }))}
                            >
                              {md.tenMucDo}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {submitted && missing.length > 0 && (
              <p className="form-error">Chưa chọn: {missing.map((tc) => tc.tenTieuChi).join(', ')}</p>
            )}
          </div>

          <div className="rv-block">
            <Input
              label="Chia sẻ thêm về kỳ lưu trú (không bắt buộc)"
              multiline
              rows={5}
              value={yKien}
              placeholder="Phòng ốc, dịch vụ, điều bạn thích hoặc cần cải thiện…"
              onChange={(e) => setYKien(e.target.value)}
              error={tooLong ? `Tối đa ${maxLen} ký tự` : undefined}
            />
            <div className={`rv-counter${tooLong ? ' is-over' : ''}`}>{yKien.trim().length}/{maxLen}</div>
          </div>

          {serverError && <p className="form-error" role="alert">{serverError}</p>}

          <div className="rv-actions">
            <Link to={MY_BOOKINGS} className="btn btn-ghost">Để sau</Link>
            <button type="submit" className="btn btn-accent btn-lg" disabled={sending}>
              {sending ? 'Đang gửi…' : 'Gửi đánh giá'}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
