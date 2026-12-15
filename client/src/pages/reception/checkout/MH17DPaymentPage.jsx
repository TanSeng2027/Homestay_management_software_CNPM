// MH17D – Thanh toán khi trả phòng (UC16, bước 4). Đường dẫn: /le-tan/tra-phong/:maHoSo/thanh-toan
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/Button';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Select from '../../../components/Select';
import Skeleton from '../../../components/Skeleton';
import { toast } from '../../../components/Toast';
import PaymentMethodCards, { TransferInfo } from '../../../components/payment/PaymentMethodCards';
import stayApi from '../../../services/stayApi';
import invoiceApi from '../../../services/invoiceApi';
import paymentApi from '../../../services/paymentApi';
import checkoutApi from '../../../services/checkoutApi';
import formatMoney from '../../../utils/formatMoney';
import getErrorMessage, { getErrorCode } from '../../../utils/getErrorMessage';
import { PAYMENT_METHODS } from '../../../constants/services';
import { PATHS, toPath } from '../../../constants/paths';
import CheckoutProgress from './CheckoutProgress';
import '../../../styles/pages.css';

const METHOD_OPTIONS = PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.label }));

/** Gợi ý mệnh giá: đúng số, làm tròn lên 100.000 đ và 500.000 đ */
function cashSuggestions(amount) {
  const up = (step) => Math.ceil(amount / step) * step;
  return [...new Set([amount, up(100000), up(500000)])].filter((v) => v > 0);
}

export default function MH17DPaymentPage() {
  const { maHoSo } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [error, setError] = useState('');
  const [showDetail, setShowDetail] = useState(false);

  const [method, setMethod] = useState('TIEN_MAT');
  const [cashGiven, setCashGiven] = useState('');
  const [split, setSplit] = useState(false);
  const [rows, setRows] = useState([{ maPT: 'TIEN_MAT', soTien: '' }, { maPT: 'CHUYEN_KHOAN', soTien: '' }]);
  const [refundMethod, setRefundMethod] = useState('TIEN_MAT');
  const [shortfall, setShortfall] = useState(0);
  const [failure, setFailure] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await stayApi.get(maHoSo);
      if (data.data.TrangThai === 'DA_TRA_PHONG') {
        navigate(toPath(PATHS.CHECK_OUT_DONE, { maHoSo }), { replace: true });
        return;
      }
      if (!data.data.hoaDon) {
        navigate(toPath(PATHS.CHECK_OUT_BILL, { maHoSo }), { replace: true });
        return;
      }
      const res = await invoiceApi.get(data.data.hoaDon.MaHD);
      setInvoice(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [maHoSo, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const paid = useMemo(
    () => (invoice?.giaoDichs || []).reduce((s, g) => s + (g.MaLoaiGD === 'THANH_TOAN' ? g.SoTien : g.MaLoaiGD === 'HOAN_TIEN' ? -g.SoTien : 0), 0),
    [invoice],
  );

  useEffect(() => {
    if (invoice) setCashGiven(String(Math.max(0, invoice.ThucThu - paid)));
  }, [invoice, paid]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!invoice) return <Skeleton rows={10} />;

  const due = invoice.ThucThu - paid; // âm: phải hoàn lại khách
  const refund = due < 0 ? -due : 0;
  const splitTotal = rows.reduce((s, r) => s + (Number(r.soTien) || 0), 0);
  const change = method === 'TIEN_MAT' && !split ? Math.max(0, (Number(cashGiven) || 0) - due) : 0;

  function buildPayments() {
    if (split) return rows.filter((r) => Number(r.soTien) > 0).map((r) => ({ maPT: r.maPT, soTien: Number(r.soTien) }));
    if (method === 'TIEN_MAT') return [{ maPT: 'TIEN_MAT', soTien: Math.min(Number(cashGiven) || 0, due) }];
    return [{ maPT: method, soTien: due }];
  }

  async function pay({ choPhepThieu = false } = {}) {
    setFailure('');
    setSubmitting(true);
    try {
      const body = refund
        ? { loai: 'THANH_TOAN', maHD: invoice.MaHD, payments: [], maPTHoan: refundMethod }
        : { loai: 'THANH_TOAN', maHD: invoice.MaHD, payments: buildPayments(), tienKhachDua: Number(cashGiven) || undefined, choPhepThieu };
      const { data } = await paymentApi.pay(body);
      if (data.data.hoaDon.MaTT !== 'DA_THANH_TOAN') {
        toast.warning(`Đã lưu hóa đơn ${invoice.MaHD} ở trạng thái Chờ thanh toán – còn thiếu ${formatMoney(data.data.conThieu)}`);
        setShortfall(0);
        load();
        return;
      }
      await checkoutApi.checkout(maHoSo);
      navigate(toPath(PATHS.CHECK_OUT_DONE, { maHoSo }), { state: { justDone: true } });
    } catch (err) {
      if (getErrorCode(err) === 'PAYMENT_NOT_ENOUGH') {
        setShortfall(err.response.data.error.details?.conThieu || due - buildPayments().reduce((s, p) => s + p.soTien, 0));
      } else {
        setFailure(getErrorMessage(err, 'Thanh toán không thành công'));
      }
    } finally {
      setSubmitting(false);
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
        <h1 className="pg-title">Thanh toán – {invoice.hoSo?.phong?.SoPhong} – {invoice.MaHD}</h1>
      </div>
      <CheckoutProgress step={3} />

      <div className="split-4-8" style={{ gridTemplateColumns: 'minmax(320px, 1fr) minmax(0, 1fr)' }}>
        <Card title="Bảng kê" extra={<Button size="sm" variant="ghost" onClick={() => setShowDetail((v) => !v)}>{showDetail ? 'Thu gọn' : 'Xem chi tiết'}</Button>}>
          {showDetail &&
            invoice.chiTiets.map((c) => (
              <div key={c.MaCTHD} className="row-between" style={{ padding: '4px 0' }}>
                <span>{c.TenKhoan} × {c.SoLuong}</span>
                <span>{formatMoney(c.ThanhTien)}</span>
              </div>
            ))}
          <div className="row-between" style={{ padding: '4px 0' }}><span>Tạm tính</span><span>{formatMoney(invoice.TamTinh)}</span></div>
          {invoice.GiamGia > 0 && <div className="row-between" style={{ padding: '4px 0' }}><span>Giảm giá</span><span>−{formatMoney(invoice.GiamGia)}</span></div>}
          <div className="row-between" style={{ padding: '4px 0' }}><span>Trừ tiền cọc</span><span>−{formatMoney(invoice.TienCocTru)}</span></div>
          {paid !== 0 && <div className="row-between" style={{ padding: '4px 0' }}><span>Đã thu trước</span><span>−{formatMoney(paid)}</span></div>}
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <div className="muted">{refund ? 'Hoàn lại khách' : 'Số cần thu'}</div>
            <div className="money-lg" style={{ fontSize: 44 }}>{formatMoney(refund || due)}</div>
          </div>
        </Card>

        <Card title={refund ? 'Hoàn tiền cho khách' : 'Phương thức thanh toán'}>
          {refund ? (
            <div className="grid">
              <div className="alert alert-info">Tiền cọc lớn hơn tổng. Hoàn lại khách {formatMoney(refund)}.</div>
              <PaymentMethodCards value={refundMethod} onChange={setRefundMethod} />
            </div>
          ) : (
            <div className="grid">
              {!split && <PaymentMethodCards value={method} onChange={setMethod} />}

              {!split && method === 'TIEN_MAT' && (
                <div className="grid">
                  <Input label="Tiền khách đưa" type="number" min={0} value={cashGiven} onChange={(e) => setCashGiven(e.target.value)} />
                  <div className="row">
                    {cashSuggestions(due).map((v) => (
                      <button key={v} type="button" className="chip" onClick={() => setCashGiven(String(v))}>{formatMoney(v)}</button>
                    ))}
                  </div>
                  <div className="row-between">
                    <span>Tiền thối lại</span>
                    <strong>{formatMoney(change)}</strong>
                  </div>
                </div>
              )}

              {!split && method !== 'TIEN_MAT' && <TransferInfo amount={due} content={`${maHoSo} ${invoice.hoSo?.phong?.SoPhong || ''}`.trim()} method={method} />}

              {split ? (
                <div className="grid">
                  {rows.map((r, i) => (
                    <div key={i} className="row">
                      <div style={{ width: 180 }}>
                        <Select value={r.maPT} onChange={(e) => setRows((list) => list.map((x, j) => (j === i ? { ...x, maPT: e.target.value } : x)))} options={METHOD_OPTIONS} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <Input type="number" min={0} value={r.soTien} placeholder="Số tiền" onChange={(e) => setRows((list) => list.map((x, j) => (j === i ? { ...x, soTien: e.target.value } : x)))} />
                      </div>
                    </div>
                  ))}
                  <div className="row-between">
                    <span>Còn lại</span>
                    <strong className={due - splitTotal === 0 ? '' : 'error-text'}>{formatMoney(due - splitTotal)}</strong>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setSplit(false)}>Một phương thức</Button>
                </div>
              ) : (
                <Button size="sm" variant="ghost" onClick={() => setSplit(true)}>+ Thanh toán bằng nhiều phương thức</Button>
              )}
            </div>
          )}

          {shortfall > 0 && (
            <div className="alert alert-warning" style={{ marginTop: 16 }}>
              Còn thiếu {formatMoney(shortfall)}.
              <div className="row" style={{ marginTop: 8 }}>
                <Button size="sm" variant="secondary" onClick={() => pay({ choPhepThieu: true })}>Lưu hóa đơn trạng thái Chờ thanh toán</Button>
                <Button size="sm" variant="ghost" onClick={() => setShortfall(0)}>Nhập lại số tiền</Button>
              </div>
            </div>
          )}
          {failure && (
            <div className="alert alert-error" style={{ marginTop: 16 }}>
              {failure}
              <div className="row" style={{ marginTop: 8 }}>
                <Button size="sm" onClick={() => pay()}>Thử lại</Button>
                <Button size="sm" variant="secondary" onClick={() => { setFailure(''); setSplit(false); setMethod('TIEN_MAT'); }}>Đổi phương thức</Button>
              </div>
            </div>
          )}

          <div style={{ marginTop: 24 }}>
            <Button size="lg" onClick={() => pay()} disabled={submitting} style={{ width: '100%' }}>
              {refund ? 'Xác nhận đã hoàn tiền' : 'Xác nhận đã thu tiền'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
