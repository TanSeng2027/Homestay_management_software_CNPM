// MH10 – Đơn đặt phòng của tôi và hủy đặt phòng (UC10)
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import EmptyState from '../../components/EmptyState';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import bookingApi from '../../services/bookingApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import { PATHS, toPath } from '../../constants/paths';
import CancelBookingDialog from './CancelBookingDialog';
import '../../styles/pages.css';

const TABS = [
  { value: 'SAP_TOI', label: 'Sắp tới' },
  { value: 'HOAN_TAT', label: 'Đã hoàn tất' },
  { value: 'DA_HUY', label: 'Đã hủy' },
];

export default function MH10MyBookingsPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('SAP_TOI');
  const [bookings, setBookings] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  const load = useCallback(() => {
    setBookings(null);
    bookingApi
      .mine(tab)
      .then(({ data }) => setBookings(data.data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setBookings([]);
      });
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const closeDialog = useCallback(() => setCancelling(null), []);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Trang chủ</span>
          <span>Đơn của tôi</span>
        </div>
        <h1 className="pg-title">Đơn đặt phòng của tôi</h1>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.value} type="button" className={`tab ${tab === t.value ? 'active' : ''}`} onClick={() => setTab(t.value)}>
            {t.label}
          </button>
        ))}
      </div>

      {!bookings ? (
        <Skeleton rows={6} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="Chưa có đơn nào"
          description={tab === 'SAP_TOI' ? 'Tìm một homestay và đặt phòng cho chuyến đi sắp tới.' : 'Không có đơn trong mục này.'}
          action={tab === 'SAP_TOI' ? <Button onClick={() => navigate('/')}>Tìm homestay</Button> : null}
        />
      ) : (
        <div className="grid">
          {bookings.map((b) => (
            <Card key={b.MaDP}>
              <div className="row-between">
                <div>
                  <div className="row" style={{ gap: 12 }}>
                    <strong style={{ fontSize: 18 }}>{b.MaDP}</strong>
                    <StatusBadge type="booking" status={b.MaTT} />
                  </div>
                  <div style={{ marginTop: 6 }}>{b.phong?.homestay?.TenHomestay} · {b.phong?.SoPhong} – {b.phong?.loaiPhong?.TenLoaiPhong}</div>
                  <div className="muted" style={{ marginTop: 4 }}>
                    {formatDate(b.NgayNhan)} – {formatDate(b.NgayTra)} · {b.SoNguoiLon} người lớn{b.SoTreEm ? ` ${b.SoTreEm} trẻ em` : ''} · Tiền cọc {formatMoney(b.tienCocDaThu)}
                  </div>
                </div>
                <div className="pg-actions">
                  <Button variant="secondary" onClick={() => navigate(toPath(PATHS.MY_BOOKING_DETAIL, { maDP: b.MaDP }))}>Xem chi tiết</Button>
                  {['CHO_XAC_NHAN', 'DA_XAC_NHAN'].includes(b.MaTT) && (
                    <Button variant="danger" onClick={() => setCancelling(b)}>Hủy đặt phòng</Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CancelBookingDialog
        booking={cancelling}
        onClose={closeDialog}
        onCancelled={() => {
          setCancelling(null);
          load();
        }}
      />
    </div>
  );
}
