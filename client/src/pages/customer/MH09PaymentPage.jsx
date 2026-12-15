// MH09 – Thanh toán tiền cọc của khách (UC09). Đường dẫn: /thanh-toan/:maDP
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import PaymentMethodCards, { TransferInfo } from '../../components/payment/PaymentMethodCards';
import paymentApi from '../../services/paymentApi';
import formatMoney from '../../utils/formatMoney';
import getErrorMessage from '../../utils/getErrorMessage';
import '../../styles/pages.css';

export default function MH09PaymentPage() {
  const { maDP } = useParams();
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [method, setMethod] = useState('CHUYEN_KHOAN');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState('');

  useEffect(() => {
    paymentApi
      .depositInfo(maDP)
      .then(({ data }) => {
        setInfo(data.data);
        setAmount(String(data.data.conPhaiCoc || data.data.toiDaDuocNop));
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [maDP]);

  async function handlePay() {
    setFailure('');
    const soTien = Number(amount);
    if (!(soTien > 0)) {
      setFailure('Nhập số tiền cần thanh toán');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await paymentApi.pay({ loai: 'THU_COC', maDP, payments: [{ maPT: method, soTien }] });
      setResult(data.data);
    } catch (err) {
      setFailure(getErrorMessage(err, 'Thanh toán không thành công – thử lại hoặc đổi phương thức'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) return <div className="alert alert-error">{loadError}</div>;
  if (!info) return <Skeleton rows={8} />;

  if (result) {
    const last = result.giaoDichs[result.giaoDichs.length - 1];
    return (
      <div className="pg" style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
        <Card>
          <div style={{ fontSize: 48, color: '#16A34A' }}>✔</div>
          <h1 className="pg-title">Thanh toán thành công</h1>
          <p>
            Đã nhận <strong className="money">{formatMoney(result.giaoDichs.reduce((s, g) => s + g.SoTien, 0))}</strong> tiền cọc cho đơn {maDP}.
          </p>
          <p className="muted">Mã giao dịch {last.MaGD}</p>
          <p className="muted">Lễ tân sẽ xác nhận đơn trong thời gian sớm nhất.</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Button variant="secondary" onClick={() => window.print()}>In biên nhận</Button>
            <Button onClick={() => navigate(`/don-cua-toi/${maDP}`)}>Xem đơn đặt phòng</Button>
          </div>
        </Card>
      </div>
    );
  }

  const nothingDue = info.toiDaDuocNop <= 0 || !['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(info.trangThai);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span><Link to="/don-cua-toi">Đơn của tôi</Link></span>
          <span>{maDP}</span>
          <span>Thanh toán</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Thanh toán tiền cọc – {maDP}</h1>
          <StatusBadge type="booking" status={info.trangThai} />
        </div>
      </div>

      <div className="split-8-4">
        <Card title="Các khoản">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 15 }}>
            <tbody>
              <tr>
                <td style={{ padding: '10px 0' }}>Tiền thuê phòng {info.soDem} đêm × {formatMoney(info.donGia)}</td>
                <td className="text-right">{formatMoney(info.tongTienPhong)}</td>
              </tr>
              <tr>
                <td style={{ padding: '10px 0' }}>Tiền cọc tối thiểu</td>
                <td className="text-right">{formatMoney(info.tienCocYeuCau)}</td>
              </tr>
              <tr>
                <td style={{ padding: '10px 0' }}>Đã thanh toán</td>
                <td className="text-right">−{formatMoney(info.tienCocDaThu)}</td>
              </tr>
              <tr style={{ borderTop: '1px solid #E2E8F0' }}>
                <td style={{ padding: '14px 0', fontWeight: 700 }}>Cần thanh toán bây giờ</td>
                <td className="text-right money-lg">{formatMoney(info.conPhaiCoc)}</td>
              </tr>
            </tbody>
          </table>
          {/* Phần còn lại tính sau khoản sắp nộp, không phải tổng tiền phòng */}
          <p className="muted">
            Phần còn lại ({formatMoney(Math.max(0, info.tongTienPhong - info.tienCocDaThu - (nothingDue ? 0 : Number(amount) || info.conPhaiCoc)))}) và dịch vụ phát sinh thanh toán khi trả phòng.
          </p>
        </Card>

        <Card title="Phương thức thanh toán">
          {nothingDue ? (
            <div className="alert alert-success">Đơn này không còn khoản cọc cần thanh toán.</div>
          ) : (
            <div className="grid">
              <PaymentMethodCards value={method} onChange={setMethod} />
              <Input
                label="Số tiền thanh toán (đồng)"
                type="number"
                min={info.conPhaiCoc}
                max={info.toiDaDuocNop}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                hint={`Tối thiểu ${formatMoney(info.conPhaiCoc)}, tối đa ${formatMoney(info.toiDaDuocNop)}`}
              />
              {method !== 'TIEN_MAT' && <TransferInfo amount={Number(amount) || 0} content={`${maDP} COC`} method={method} />}
              {method === 'TIEN_MAT' && <div className="alert alert-info">Thanh toán tiền mặt tại quầy lễ tân khi nhận phòng.</div>}
              {failure && (
                <div className="alert alert-error">
                  {failure}
                  <div className="row" style={{ marginTop: 8 }}>
                    <Button size="sm" onClick={handlePay}>Thử lại</Button>
                    <Button size="sm" variant="secondary" onClick={() => setFailure('')}>Đổi phương thức</Button>
                  </div>
                </div>
              )}
              <Button size="lg" onClick={handlePay} disabled={submitting || method === 'TIEN_MAT'}>
                Xác nhận thanh toán
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
