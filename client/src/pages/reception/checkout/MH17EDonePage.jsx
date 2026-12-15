// MH17E – Hoàn tất trả phòng (UC16, bước 5). Đường dẫn: /le-tan/tra-phong/:maHoSo/hoan-tat
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/Button';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Skeleton from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { toast } from '../../../components/Toast';
import checkoutApi from '../../../services/checkoutApi';
import invoiceApi, { openInvoicePdf } from '../../../services/invoiceApi';
import formatMoney from '../../../utils/formatMoney';
import formatDateTime, { formatTime } from '../../../utils/formatDateTime';
import getErrorMessage from '../../../utils/getErrorMessage';
import { PATHS } from '../../../constants/paths';
import CheckoutProgress from './CheckoutProgress';
import InvoicePaper from '../InvoicePaper';
import '../../../styles/pages.css';

export default function MH17EDonePage() {
  const { maHoSo } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [summary, setSummary] = useState(null);
  const [invoice, setInvoice] = useState(null);
  const [email, setEmail] = useState('');
  // StrictMode (chế độ dev) chạy effect 2 lần: chỉ báo "Đã trả phòng" một lần
  const toasted = useRef(false);

  useEffect(() => {
    checkoutApi
      .summary(maHoSo)
      .then(async ({ data }) => {
        setSummary(data.data);
        setEmail(data.data.hoSo.khachHang?.Email || '');
        if (data.data.hoaDon) {
          const res = await invoiceApi.get(data.data.hoaDon.MaHD);
          setInvoice(res.data.data);
        }
        if (location.state?.justDone && !toasted.current) {
          toasted.current = true;
          toast.success(`Đã trả phòng ${data.data.hoSo.phong?.SoPhong} – phòng chuyển sang Chờ dọn`);
        }
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [maHoSo, location.state]);

  if (!summary) return <Skeleton rows={10} />;

  const { hoSo, hoaDon, giaoDichs } = summary;
  const lastTx = giaoDichs[giaoDichs.length - 1];
  const reviewLink = `${window.location.origin}/danh-gia/${hoSo.MaDP}`;

  function sendEmail() {
    const subject = `Hóa đơn ${hoaDon.MaHD} – ${hoSo.phong?.homestay?.TenHomestay || 'Homestay Góc Nhỏ'}`;
    const body = [
      `Kính gửi ${hoSo.khachHang?.HoTen},`,
      `Cảm ơn quý khách đã lưu trú tại phòng ${hoSo.phong?.SoPhong}.`,
      `Hóa đơn ${hoaDon.MaHD}: tổng thực thu ${formatMoney(hoaDon.ThucThu)}, thanh toán lúc ${formatDateTime(hoaDon.NgayThanhToan)}.`,
      `Mời quý khách đánh giá kỳ lưu trú: ${reviewLink}`,
    ].join('\n');
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  async function copyReviewLink() {
    try {
      await navigator.clipboard.writeText(reviewLink);
      toast.success('Đã sao chép link đánh giá, gửi cho khách qua Zalo/SMS');
    } catch {
      toast.error('Không sao chép được, link: ' + reviewLink);
    }
  }

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Trả phòng</span>
          <span>{maHoSo}</span>
        </div>
      </div>
      <CheckoutProgress step={5} />

      <div className="split-8-4" style={{ gridTemplateColumns: 'minmax(0, 1fr) 380px' }}>
        <div className="grid">
          <Card>
            <div style={{ textAlign: 'center', padding: 16 }}>
              <div style={{ fontSize: 56, color: '#16A34A' }}>✔</div>
              <h1 className="pg-title">Trả phòng thành công – {hoSo.phong?.SoPhong}</h1>
              {hoaDon && (
                <p className="muted">
                  Hóa đơn {hoaDon.MaHD} đã thanh toán {formatMoney(Math.abs(hoaDon.ThucThu))} lúc {formatTime(hoaDon.NgayThanhToan)},{' '}
                  {formatDateTime(hoaDon.NgayThanhToan).split(' ')[1]}
                  {lastTx ? ` – mã giao dịch ${lastTx.MaGD}` : ''}
                </p>
              )}
            </div>
          </Card>

          <div className="grid cols-3">
            <Card title="Khách">
              <p style={{ margin: 0 }}>{hoSo.khachHang?.HoTen}</p>
              <p className="muted" style={{ margin: 0 }}>{hoSo.SoDemTinhTien || hoSo.datPhong?.SoDem} đêm</p>
            </Card>
            <Card title="Hóa đơn">
              {hoaDon ? <StatusBadge type="invoice" status={hoaDon.MaTT} /> : '—'}
            </Card>
            <Card title="Phòng">
              <div className="row" style={{ gap: 6 }}>
                <strong>{hoSo.phong?.SoPhong}</strong> → <StatusBadge type="room" status={hoSo.phong?.MaTT} />
              </div>
              <p className="muted" style={{ margin: '4px 0 0' }}>Đã báo nhân viên dọn phòng</p>
            </Card>
          </div>

          {hoaDon && (
            <Card title="Gửi cho khách">
              <div className="row">
                <Button variant="secondary" onClick={() => openInvoicePdf(hoaDon.MaHD, { print: true }).catch((e) => toast.error(getErrorMessage(e)))}>In hóa đơn</Button>
                <Button variant="secondary" onClick={() => openInvoicePdf(hoaDon.MaHD, { download: true }).catch((e) => toast.error(getErrorMessage(e)))}>Xuất PDF</Button>
                <Button variant="secondary" onClick={copyReviewLink}>Gửi link đánh giá cho khách</Button>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <div style={{ flex: 1 }}>
                  <Input label="Email khách" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <Button variant="secondary" disabled={!email} onClick={sendEmail}>Gửi hóa đơn qua email</Button>
              </div>
            </Card>
          )}

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button size="lg" onClick={() => navigate(PATHS.CHECK_OUT_LIST)}>Về danh sách trả phòng</Button>
          </div>
        </div>

        <div style={{ height: 842 * 0.6, overflow: 'hidden' }}>
          <InvoicePaper invoice={invoice} scale={0.6} />
        </div>
      </div>
    </div>
  );
}
