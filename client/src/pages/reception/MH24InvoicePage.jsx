// MH24 – Hóa đơn (BM04). ?ma=HD000001 để mở sẵn một hóa đơn
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import invoiceApi, { openInvoicePdf } from '../../services/invoiceApi';
import formatMoney from '../../utils/formatMoney';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import InvoicePaper from './InvoicePaper';
import '../../styles/pages.css';

const FILTERS = [
  { value: '', label: 'Tất cả' },
  { value: 'DA_THANH_TOAN', label: 'Đã thanh toán' },
  { value: 'CHO_THANH_TOAN', label: 'Chờ thanh toán' },
  { value: 'DA_HUY', label: 'Đã hủy' },
];

export default function MH24InvoicePage() {
  const [params, setParams] = useSearchParams();
  const selected = params.get('ma');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [list, setList] = useState(null);
  const [invoice, setInvoice] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      invoiceApi
        .list({ q, trangThai: status || undefined, pageSize: 50 })
        .then(({ data }) => {
          setList(data.data);
          if (!selected && data.data[0]) setParams({ ma: data.data[0].MaHD }, { replace: true });
        })
        .catch((err) => {
          toast.error(getErrorMessage(err));
          setList([]);
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [q, status, selected, setParams]);

  useEffect(() => {
    if (!selected) return;
    setInvoice(null);
    invoiceApi
      .get(selected)
      .then(({ data }) => setInvoice(data.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [selected]);

  const pdf = (opts) => openInvoicePdf(selected, opts).catch((err) => toast.error(getErrorMessage(err)));

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Đặt phòng &amp; thanh toán</span>
          <span>Hóa đơn</span>
        </div>
        <h1 className="pg-title">Hóa đơn</h1>
      </div>

      <div className="split-4-8" style={{ gridTemplateColumns: 'minmax(320px, 1fr) minmax(0, 2fr)' }}>
        <Card>
          <Input placeholder="Mã hóa đơn, mã đơn, tên khách, phòng" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="row" style={{ margin: '12px 0', gap: 6 }}>
            {FILTERS.map((f) => (
              <button key={f.label} type="button" className={`chip ${status === f.value ? 'active' : ''}`} onClick={() => setStatus(f.value)}>
                {f.label}
              </button>
            ))}
          </div>
          {!list ? (
            <Skeleton rows={6} />
          ) : list.length === 0 ? (
            <EmptyState title="Không có hóa đơn" />
          ) : (
            <div className="grid" style={{ gap: 8 }}>
              {list.map((inv) => (
                <button key={inv.MaHD} type="button" className={`list-item ${selected === inv.MaHD ? 'active' : ''}`} onClick={() => setParams({ ma: inv.MaHD })}>
                  <div className="row-between">
                    <strong>{inv.MaHD}</strong>
                    <StatusBadge type="invoice" status={inv.MaTT} />
                  </div>
                  <div className="row-between" style={{ marginTop: 4 }}>
                    <span>{inv.datPhong?.khachHang?.HoTen} · {inv.hoSo?.phong?.SoPhong}</span>
                    <span className="money">{formatMoney(inv.ThucThu)}</span>
                  </div>
                  <div className="muted" style={{ textAlign: 'left' }}>{formatDateTime(inv.NgayLap)}</div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <div className="grid" style={{ justifyItems: 'center' }}>
          {selected && (
            <div className="row" style={{ alignSelf: 'stretch', justifyContent: 'flex-end' }}>
              <Button variant="secondary" onClick={() => pdf({ print: true })}>In</Button>
              <Button onClick={() => pdf({ download: true })}>Xuất PDF</Button>
            </div>
          )}
          {selected && !invoice ? <Skeleton rows={12} /> : <InvoicePaper invoice={invoice} />}
        </div>
      </div>
    </div>
  );
}
