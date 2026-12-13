// Người phụ trách: Nguyễn Đức Trọng
// MH07 – Chi tiết homestay (UC06).
// Trái: ảnh, mô tả, tiện nghi, chính sách hủy, phòng trống theo ngày, đánh giá.
// Phải: thẻ đặt phòng dính (ngày, số khách, tạm tính, cọc theo TS_DP01) -> chuyển sang MH08 của Tài.
// Ngày và số khách nằm trên URL (?ngayNhan&ngayTra&soNguoiLon&soTreEm) để giữ khi F5 / quay lại.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BedDouble, Clock, Info, MapPin, Maximize2, RotateCcw, ShieldCheck, Users, Wallet } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import searchApi from '../../services/searchApi';
import { errorCode, errorMessage } from '../../constants/errorMessages';
import { PATHS } from '../../constants/paths';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import { dateFromToday, nightsBetween, validateDates } from '../../utils/searchParams';
import HomestayImage from '../../components/homestay/HomestayImage';
import StarRating, { Stars, formatScore } from '../../components/homestay/StarRating';
import amenityIcon from '../../components/homestay/amenityIcons';
import GuestPicker from '../../components/homestay/GuestPicker';
import Breadcrumb from '../../components/Breadcrumb';
import DatePicker from '../../components/DatePicker';
import EmptyState from '../../components/EmptyState';
import Skeleton from '../../components/Skeleton';
import Card from '../../components/Card';

const MUC_DO_BADGE = { HAI_LONG: 'badge-green', BINH_THUONG: 'badge-yellow', KHONG_HAI_LONG: 'badge-red' };

function initials(name = '') {
  const parts = name.trim().split(/\s+/);
  return (parts[parts.length - 1] || '?').charAt(0).toUpperCase();
}

export default function MH07HomestayDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const ngayNhan = params.get('ngayNhan') || '';
  const ngayTra = params.get('ngayTra') || '';
  const soNguoiLon = Number(params.get('soNguoiLon')) || 2;
  const soTreEm = Number(params.get('soTreEm')) || 0;
  const soKhach = soNguoiLon + soTreEm;
  const hasDates = Boolean(ngayNhan && ngayTra && ngayTra > ngayNhan);

  const [maPhong, setMaPhong] = useState(null);
  const [bookError, setBookError] = useState('');

  const { data: hs, loading, error, reload } = useFetch(
    () => searchApi.detail(id, hasDates ? { ngayNhan, ngayTra, soKhach } : { soKhach }),
    [id, ngayNhan, ngayTra, soKhach],
  );

  const setQuery = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === '' || v === undefined || v === null ? next.delete(k) : next.set(k, String(v))));
    setParams(next, { replace: true });
    setBookError('');
  };

  // Phòng đang chọn (tìm trong mọi loại phòng)
  const selected = useMemo(() => {
    if (!hs || !maPhong) return null;
    for (const lp of hs.loaiPhong) {
      const p = lp.phong.find((x) => x.maPhong === maPhong);
      if (p) return { ...p, tenLoaiPhong: lp.tenLoaiPhong };
    }
    return null;
  }, [hs, maPhong]);

  if (loading && !hs) {
    return (
      <div className="hd-page" aria-busy="true">
        <Skeleton rows={2} />
        <div className="hd-gallery" style={{ marginTop: 16 }}><div className="hd-gallery__item" /></div>
        <Skeleton rows={8} />
      </div>
    );
  }

  if (error) {
    const notFound = errorCode(error) === 'HOMESTAY_NOT_FOUND';
    return (
      <EmptyState
        title={notFound ? 'Không tìm thấy homestay' : 'Không tải được thông tin homestay'}
        description={errorMessage(error)}
        action={
          notFound ? (
            <Link to="/search" className="btn btn-primary">Tìm homestay khác</Link>
          ) : (
            <button type="button" className="btn btn-primary" onClick={reload}>Thử lại</button>
          )
        }
      />
    );
  }
  if (!hs) return null;

  const soDem = hasDates ? nightsBetween(ngayNhan, ngayTra) : 0;
  // Chưa chọn phòng: tạm tính theo phòng rẻ nhất còn trống và đủ chỗ cho số khách
  const freeRooms = hs.loaiPhong.flatMap((lp) => lp.phong).filter((p) => p.conTrong);
  const giaRe = freeRooms.length ? Math.min(...freeRooms.map((p) => p.giaMoiDem)) : null;
  const giaDem = selected ? selected.giaMoiDem : giaRe;
  const tongTien = soDem * (giaDem || 0);
  const tienCoc = Math.round((tongTien * hs.chinhSach.tyLeCoc) / 100);
  const anh = hs.anh.length ? hs.anh : [{ maAnh: 'ph', duongDan: '' }];
  const gallery = Array.from({ length: 5 }, (_, i) => anh[i] || { maAnh: `ph-${i}`, duongDan: '' });
  const dg = hs.danhGia;
  const roomStillFree = selected && selected.conTrong;

  const book = () => {
    const msg = validateDates(ngayNhan, ngayTra) || (!hasDates ? 'Chọn ngày nhận và ngày trả phòng' : '');
    if (msg) return setBookError(msg);
    if (!selected) return setBookError('Chọn một phòng ở mục "Phòng còn trống"');
    if (!roomStillFree) return setBookError('Phòng này không còn trống hoặc không đủ chỗ cho số khách đã chọn');
    const q = new URLSearchParams({
      maHomestay: hs.maHomestay,
      maPhong: selected.maPhong,
      ngayNhan,
      ngayTra,
      soNguoiLon: String(soNguoiLon),
      soTreEm: String(soTreEm),
    });
    return navigate(`${PATHS.BOOKING}?${q.toString()}`);
  };

  return (
    <div className="hd-page">
      <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Tìm homestay', to: '/search' }, { label: hs.tenHomestay }]} />

      <div className="hd-head">
        <div>
          <h1>{hs.tenHomestay}</h1>
          <div className="hd-head__meta">
            <span><MapPin size={16} aria-hidden /> {hs.diaChi}</span>
            <StarRating value={dg.diemTB} count={dg.soDanhGia} />
          </div>
        </div>
        {hs.giaTu ? (
          <p className="hs-card__price">từ <strong>{formatMoney(hs.giaTu)}</strong>/đêm</p>
        ) : null}
      </div>

      <div className="hd-gallery">
        {gallery.map((a, i) => (
          <div key={a.maAnh} className="hd-gallery__item">
            <HomestayImage src={a.duongDan} seed={hs.maHomestay} index={i} alt={i === 0 ? `Ảnh ${hs.tenHomestay}` : ''} />
          </div>
        ))}
      </div>

      <div className="hd-layout">
        <div>
          <section className="hd-section">
            <h2>Giới thiệu</h2>
            <p>{hs.moTa || 'Chủ nhà chưa cập nhật mô tả.'}</p>
          </section>

          <section className="hd-section">
            <h2>Tiện nghi</h2>
            <ul className="hd-amenities">
              {hs.tienNghi.map((name) => {
                const Icon = amenityIcon(name);
                return <li key={name}><Icon size={20} aria-hidden /> {name}</li>;
              })}
            </ul>
          </section>

          <section className="hd-section">
            <h2>Chính sách</h2>
            <div className="hd-policy">
              <div className="hd-policy__item">
                <Clock size={20} aria-hidden />
                <div><strong>Nhận phòng {hs.chinhSach.gioNhanPhong} · Trả phòng {hs.chinhSach.gioTraPhong}</strong><span>Xuất trình CCCD khi nhận phòng</span></div>
              </div>
              <div className="hd-policy__item">
                <Wallet size={20} aria-hidden />
                <div><strong>Đặt cọc {hs.chinhSach.tyLeCoc}%</strong><span>Phần còn lại thanh toán khi trả phòng</span></div>
              </div>
              <div className="hd-policy__item">
                <RotateCcw size={20} aria-hidden />
                <div>
                  <strong>Hủy trước {hs.chinhSach.gioHuyMienPhi} giờ: hoàn {hs.chinhSach.tyLeHoanCoc}% tiền cọc</strong>
                  <span>Hủy trễ hơn: không hoàn cọc</span>
                </div>
              </div>
              <div className="hd-policy__item">
                <ShieldCheck size={20} aria-hidden />
                <div><strong>Homestay đã được kiểm duyệt</strong><span><Link to="/policy#dat-huy">Xem đầy đủ chính sách</Link></span></div>
              </div>
            </div>
          </section>

          <section className="hd-section" id="phong">
            <h2>Phòng còn trống</h2>
            {!hasDates && (
              <p className="form-hint" style={{ marginBottom: 12 }}>
                <Info size={14} aria-hidden /> Chọn ngày ở thẻ đặt phòng để xem phòng nào còn trống.
              </p>
            )}
            {hs.loaiPhong.map((lp) => (
              <div key={lp.maLoaiPhong} className="room-type">
                <div className="room-type__head">
                  <div>
                    <h3>{lp.tenLoaiPhong}</h3>
                    <div className="room-type__specs">
                      <span><Users size={14} aria-hidden /> Tối đa {lp.sucChua} khách</span>
                      {lp.loaiGiuong && <span><BedDouble size={14} aria-hidden /> {lp.loaiGiuong}</span>}
                      {lp.dienTich ? <span><Maximize2 size={14} aria-hidden /> {lp.dienTich} m²</span> : null}
                    </div>
                  </div>
                  <div className="room-type__price">
                    <strong>{formatMoney(lp.giaTu)}</strong>
                    <span>/đêm · {hasDates ? `còn ${lp.soPhongTrong} phòng` : `${lp.phong.length} phòng`}</span>
                  </div>
                </div>
                <ul className="room-list">
                  {lp.phong.map((p) => {
                    const isSelected = maPhong === p.maPhong;
                    const fits = p.sucChua >= soKhach;
                    let status = 'Còn trống';
                    if (!fits) status = `Chỉ ${p.sucChua} khách`;
                    else if (!p.conTrong) status = 'Đã có khách đặt';
                    return (
                      <li key={p.maPhong} className={`room-row${isSelected ? ' is-selected' : ''}`}>
                        <span className="room-row__name">
                          {p.soPhong} – {lp.tenLoaiPhong}
                          <small>Tầng {p.tang} · {p.sucChua} khách · {formatMoney(p.giaMoiDem)}/đêm</small>
                        </span>
                        <span className={`room-row__status ${p.conTrong ? 'ok' : 'busy'}`}>{hasDates || !fits ? status : ''}</span>
                        <button
                          type="button"
                          className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                          disabled={!p.conTrong}
                          aria-pressed={isSelected}
                          onClick={() => {
                            setMaPhong(isSelected ? null : p.maPhong);
                            setBookError('');
                          }}
                        >
                          {isSelected ? 'Đã chọn' : 'Chọn phòng'}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>

          <section className="hd-section" id="danh-gia">
            <h2>Đánh giá của khách</h2>
            {dg.soDanhGia === 0 ? (
              <p className="form-hint">Homestay chưa có đánh giá nào.</p>
            ) : (
              <>
                <div className="review-summary">
                  <div className="review-summary__score">
                    <strong>{formatScore(dg.diemTB)}</strong>
                    <Stars value={Math.round(dg.diemTB)} size={16} />
                    <span>{dg.soDanhGia} đánh giá</span>
                  </div>
                  <div className="review-bars" aria-label="Phân bố số sao">
                    {[5, 4, 3, 2, 1].map((s) => {
                      const n = dg.phanBoSao[s] || 0;
                      return (
                        <div key={s} className="review-bar">
                          <span>{s} sao</span>
                          <span className="review-bar__track"><span className="review-bar__fill review-bar__fill--star" style={{ width: `${(n * 100) / dg.soDanhGia}%` }} /></span>
                          <span className="review-bar__value">{n}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="review-bars" aria-label="Tỷ lệ hài lòng theo tiêu chí">
                    {dg.tieuChi.map((tc) => (
                      <div key={tc.maTieuChi} className="review-bar">
                        <span>{tc.tenTieuChi}</span>
                        <span className="review-bar__track"><span className="review-bar__fill" style={{ width: `${tc.tyLeHaiLong || 0}%` }} /></span>
                        <span className="review-bar__value">{tc.tyLeHaiLong === null ? '—' : `${tc.tyLeHaiLong}%`}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="review-list">
                  {dg.moiNhat.map((r) => (
                    <article key={r.maDG} className="review-item">
                      <div className="review-item__head">
                        <span className="review-item__avatar" aria-hidden>{initials(r.tenKhach)}</span>
                        <div className="review-item__who">
                          <strong>{r.tenKhach}</strong>
                          <span>{formatDate(r.ngayGui)}</span>
                        </div>
                        <Stars value={r.soSao} />
                      </div>
                      {r.yKien && <p>{r.yKien}</p>}
                      <div className="review-item__tags">
                        {r.chiTiet.map((c) => (
                          <span key={c.maTieuChi} className={`badge ${MUC_DO_BADGE[c.maMucDo] || 'badge-gray'}`}>
                            {c.tenTieuChi}: {c.tenMucDo}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>

        <aside>
          <Card className="booking-card" aria-label="Đặt phòng">
            <div className="booking-card__price">
              <span>{giaDem ? <><strong>{formatMoney(giaDem)}</strong> /đêm</> : <strong>Hết phòng phù hợp</strong>}</span>
              <StarRating value={dg.diemTB} count={dg.soDanhGia} compact />
            </div>
            <div className="booking-card__dates">
              <DatePicker
                label="Nhận phòng"
                value={ngayNhan}
                min={dateFromToday(0)}
                onChange={(v) => setQuery({ ngayNhan: v, ngayTra: ngayTra && ngayTra <= v ? '' : ngayTra })}
              />
              <DatePicker label="Trả phòng" value={ngayTra} min={ngayNhan || dateFromToday(1)} onChange={(v) => setQuery({ ngayTra: v })} />
            </div>
            <GuestPicker soNguoiLon={soNguoiLon} soTreEm={soTreEm} onChange={(g) => setQuery(g)} />

            {selected ? (
              <div className="booking-card__room">
                Phòng {selected.soPhong} – {selected.tenLoaiPhong} ({selected.sucChua} khách)
              </div>
            ) : (
              <a href="#phong" className="btn btn-link btn-sm">Chọn phòng ở danh sách bên trái</a>
            )}

            {soDem > 0 && giaDem && (
              <div className="booking-card__lines">
                <div className="booking-card__line">
                  <span>{soDem} đêm × {formatMoney(giaDem)}</span>
                  <span>{formatMoney(tongTien)}</span>
                </div>
                <div className="booking-card__line booking-card__line--total">
                  <span>Tạm tính</span>
                  <span>{formatMoney(tongTien)}</span>
                </div>
                <div className="booking-card__line booking-card__line--deposit">
                  <span>Đặt cọc {hs.chinhSach.tyLeCoc}%</span>
                  <span>{formatMoney(tienCoc)}</span>
                </div>
              </div>
            )}

            {bookError && <p className="booking-card__error" role="alert">{bookError}</p>}
            <button type="button" className="btn btn-accent btn-lg btn-block" onClick={book}>Đặt phòng</button>
            <p className="booking-card__note">
              {loading ? 'Đang cập nhật phòng trống…' : 'Bạn chưa bị trừ tiền ở bước này'}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
