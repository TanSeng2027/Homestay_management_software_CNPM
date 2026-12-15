// MH34 – Chi tiết đơn đặt phòng của khách. Đường dẫn: /don-cua-toi/:maDP
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import Stepper from '../../components/Stepper';
import { toast } from '../../components/Toast';
import api from '../../services/api';
import bookingApi from '../../services/bookingApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import HomestayImage from '../../components/homestay/HomestayImage';
import { amenityLabel } from '../../constants/amenities';
import { PATHS } from '../../constants/paths';
import CancelBookingDialog from './CancelBookingDialog';
import '../../styles/pages.css';

const MILESTONES = [
  { key: 'datLuc', label: 'Đã đặt' },
  { key: 'cocLuc', label: 'Đã cọc' },
  { key: 'xacNhanLuc', label: 'Đã xác nhận' },
  { key: 'nhanPhongLuc', label: 'Đang lưu trú' },
  { key: 'traPhongLuc', label: 'Hoàn tất' },
];

function milestoneSteps(moc) {
  const steps = MILESTONES.map((m) => (moc[m.key] ? `${m.label} (${formatDateTime(moc[m.key])})` : m.label));
  const reached = MILESTONES.filter((m) => moc[m.key]).length;
  return { steps, current: reached }; // các bước trước `current` tô màu hoàn thành
}

/** Câu báo tình trạng hoàn tiền của đơn đã hủy, theo trạng thái thật (server trả về hoanTien). */
function refundText(b) {
  const h = b.hoanTien;
  if (!h) return b.TienHoanDuKien > 0 ? ` Tiền hoàn dự kiến ${formatMoney(b.TienHoanDuKien)}.` : '';
  if (h.trangThai === 'DA_HOAN') return ` Đã hoàn ${formatMoney(h.soTien)}${h.thoiGian ? ` lúc ${formatDateTime(h.thoiGian)}` : ''}.`;
  if (h.trangThai === 'CHO_CHI') return ` Đã duyệt hoàn ${formatMoney(h.soTien)}, kế toán đang chuyển tiền.`;
  if (h.trangThai === 'TU_CHOI') return ' Yêu cầu hoàn tiền không được duyệt.';
  return ` Tiền hoàn dự kiến ${formatMoney(h.soTien)} (chờ chủ homestay phê duyệt).`;
}

export default function MH34BookingDetailPage() {
  const { maDP } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);

  const load = useCallback(() => {
    bookingApi
      .get(maDP)
      .then(({ data }) => setBooking(data.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [maDP]);

  useEffect(() => {
    load();
  }, [load]);

  const closeCancel = useCallback(() => setCancelOpen(false), []);

  async function openInvoice() {
    try {
      const res = await api.get(`/invoices/${booking.maHD}/pdf`, { responseType: 'blob' });
      window.open(URL.createObjectURL(res.data), '_blank');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Không mở được hóa đơn'));
    }
  }

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!booking) return <Skeleton rows={10} />;

  const homestay = booking.phong?.homestay || {};
  const cover = (homestay.HinhAnh || []).find((img) => img.laAnhBia) || (homestay.HinhAnh || [])[0];
  const { steps, current } = milestoneSteps(booking.moc);
  const conPhaiCoc = Math.max(0, booking.TienCoc - booking.tienCocDaThu);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span><Link to={PATHS.MY_BOOKINGS}>Đơn của tôi</Link></span>
          <span>{booking.MaDP}</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Đơn {booking.MaDP}</h1>
          <StatusBadge type="booking" status={booking.MaTT} />
        </div>
      </div>

      {booking.MaTT === 'DA_HUY' ? (
        <div className="alert alert-warning">
          Đơn đã hủy lúc {formatDateTime(booking.NgayHuy)}
          {booking.LyDoTuChoi ? ` – Homestay từ chối: ${booking.LyDoTuChoi}` : booking.lyDoHuy ? ` – ${booking.lyDoHuy.TenLyDo}` : ''}.
          {refundText(booking)}
        </div>
      ) : (
        <Card>
          <Stepper steps={steps} current={current} />
        </Card>
      )}

      <div className="split-8-4">
        <div className="grid">
          <Card title="Homestay">
            <div className="row" style={{ alignItems: 'flex-start' }}>
              {/* Ảnh lỗi hoặc chưa có thì dùng ảnh minh họa, không để hiện chữ alt */}
              <HomestayImage src={cover?.duongDan} seed={homestay.MaHomestay} alt={homestay.TenHomestay} style={{ width: 180, height: 120, flexShrink: 0, borderRadius: 8 }} />
              <div>
                <h3 style={{ margin: 0 }}>{homestay.TenHomestay}</h3>
                <p className="muted">{homestay.DiaChi}</p>
                <div className="row">
                  <a href={`https://www.google.com/maps/search/${encodeURIComponent(homestay.DiaChi || '')}`} target="_blank" rel="noreferrer">Chỉ đường</a>
                  {homestay.Hotline && <a href={`tel:${homestay.Hotline}`}>Hotline {homestay.Hotline}</a>}
                </div>
              </div>
            </div>
          </Card>

          <Card title="Phòng">
            <dl className="kv">
              <dt>Phòng</dt>
              <dd>{booking.phong?.SoPhong} – {booking.phong?.loaiPhong?.TenLoaiPhong}</dd>
              <dt>Nhận phòng</dt>
              <dd>{formatDate(booking.NgayNhan)} từ {homestay.GioNhanPhong || '14:00'}</dd>
              <dt>Trả phòng</dt>
              <dd>{formatDate(booking.NgayTra)} trước {homestay.GioTraPhong || '12:00'}</dd>
              <dt>Số khách</dt>
              <dd>{booking.SoNguoiLon} người lớn{booking.SoTreEm ? `, ${booking.SoTreEm} trẻ em` : ''}</dd>
              <dt>Tiện nghi</dt>
              <dd>{(booking.phong?.loaiPhong?.TienNghi || []).map(amenityLabel).join(', ') || '—'}</dd>
            </dl>
          </Card>

          <Card title="Thông tin khách">
            <dl className="kv">
              <dt>Họ tên</dt>
              <dd>{booking.khachHang?.HoTen}</dd>
              <dt>Số điện thoại</dt>
              <dd>{booking.khachHang?.SoDienThoai}</dd>
              <dt>Email</dt>
              <dd>{booking.khachHang?.Email || '—'}</dd>
              <dt>Ghi chú</dt>
              <dd>{booking.GhiChu || '—'}</dd>
            </dl>
          </Card>

          <Card title="Chính sách hủy">
            <p style={{ margin: 0 }}>Hủy trước 24 giờ so với giờ nhận phòng: hoàn 100% tiền cọc. Hủy trễ hơn: không hoàn cọc.</p>
            {booking.coTheHuy && (
              <p className="muted">Bạn có thể hủy miễn phí trước {formatDateTime(booking.hanHuyMienPhi)}.</p>
            )}
          </Card>
        </div>

        <div className="grid sticky">
          <Card title="Thanh toán">
            <dl className="kv" style={{ gridTemplateColumns: '1fr auto' }}>
              <dt>Tiền phòng ({booking.SoDem} đêm)</dt>
              <dd className="text-right">{formatMoney(booking.TongTienPhong)}</dd>
              {booking.MaTT === 'DA_HUY' ? (
                <>
                  {/* Đơn đã hủy: cho thấy đã cọc bao nhiêu và đã hoàn bao nhiêu, không còn khoản phải trả */}
                  <dt>Đã cọc</dt>
                  <dd className="text-right">{formatMoney(booking.tienCocGoc ?? booking.tienCocDaThu)}</dd>
                  <dt>Đã hoàn</dt>
                  <dd className="text-right money">{formatMoney(booking.tienDaHoan || 0)}</dd>
                </>
              ) : (
                <>
                  <dt>Đã cọc</dt>
                  <dd className="text-right">{formatMoney(booking.tienCocDaThu)}</dd>
                  <dt>Còn lại khi trả phòng</dt>
                  <dd className="text-right money">{formatMoney(booking.conLaiKhiTraPhong)}</dd>
                </>
              )}
            </dl>
            <p className="muted">Chưa gồm dịch vụ phát sinh trong thời gian lưu trú.</p>
          </Card>
          <div className="grid">
            {booking.coTheHuy && conPhaiCoc > 0 && (
              <Button onClick={() => navigate(`/thanh-toan/${booking.MaDP}`)}>Thanh toán tiền cọc {formatMoney(conPhaiCoc)}</Button>
            )}
            <Button variant="secondary" onClick={() => window.print()}>Tải phiếu đặt phòng (PDF)</Button>
            {booking.MaTT === 'HOAN_TAT' && booking.maHD && <Button variant="secondary" onClick={openInvoice}>Xem hóa đơn</Button>}
            {booking.MaTT === 'HOAN_TAT' && !booking.daDanhGia && <Button onClick={() => navigate(`/danh-gia/${booking.MaDP}`)}>Viết đánh giá</Button>}
            {booking.MaTT === 'HOAN_TAT' && booking.daDanhGia && <p className="muted" style={{ textAlign: 'center', margin: 0 }}>Bạn đã đánh giá đơn này. Cảm ơn bạn!</p>}
            {booking.coTheHuy && <Button variant="danger" onClick={() => setCancelOpen(true)}>Hủy đặt phòng</Button>}
            {homestay.Hotline && (
              <Button variant="ghost" onClick={() => { window.location.href = `tel:${homestay.Hotline}`; }}>Liên hệ homestay</Button>
            )}
          </div>
        </div>
      </div>

      <CancelBookingDialog
        booking={cancelOpen ? booking : null}
        onClose={closeCancel}
        onCancelled={() => {
          setCancelOpen(false);
          load();
        }}
      />
    </div>
  );
}
