// Hộp thoại hủy đặt phòng (UC10), dùng ở MH10 và MH34.
import { useEffect, useState } from 'react';
import Modal from '../../components/Modal';
import Button from '../../components/Button';
import Select from '../../components/Select';
import Input from '../../components/Input';
import Skeleton from '../../components/Skeleton';
import { toast } from '../../components/Toast';
import bookingApi from '../../services/bookingApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';

export default function CancelBookingDialog({ booking, onClose, onCancelled }) {
  const [preview, setPreview] = useState(null);
  const [reasons, setReasons] = useState([]);
  const [maLyDo, setMaLyDo] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!booking) return;
    setPreview(null);
    setMaLyDo('');
    setGhiChu('');
    setError('');
    Promise.all([bookingApi.cancelPreview(booking.MaDP), bookingApi.cancelReasons()])
      .then(([p, r]) => {
        setPreview(p.data.data);
        setReasons(r.data.data);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err));
        onClose();
      });
  }, [booking, onClose]);

  async function handleConfirm() {
    if (!maLyDo) {
      setError('Vui lòng chọn lý do hủy');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await bookingApi.cancel(booking.MaDP, { maLyDo: Number(maLyDo), ghiChu });
      toast.success(
        data.data.tienHoan > 0
          ? `Đã hủy đơn ${booking.MaDP}. Khoản hoàn ${formatMoney(data.data.tienHoan)} đang chờ chủ homestay phê duyệt.`
          : `Đã hủy đơn ${booking.MaDP}.`,
      );
      onCancelled(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={Boolean(booking)}
      width={560}
      title={`Hủy đặt phòng ${booking?.MaDP || ''}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Giữ đơn</Button>
          <Button variant="danger" onClick={handleConfirm} disabled={!preview || submitting}>Xác nhận hủy</Button>
        </>
      }
    >
      {!preview || !booking ? (
        <Skeleton rows={5} />
      ) : (
        <div className="grid">
          <dl className="kv" style={{ gridTemplateColumns: '140px 1fr' }}>
            <dt>Phòng</dt>
            <dd>{booking.phong?.SoPhong} – {booking.phong?.loaiPhong?.TenLoaiPhong}</dd>
            <dt>Thời gian</dt>
            <dd>{formatDate(booking.NgayNhan)} → {formatDate(booking.NgayTra)}</dd>
            <dt>Tiền cọc đã nộp</dt>
            <dd>{formatMoney(preview.tienCocDaThu)}</dd>
          </dl>
          <div className="alert alert-info">{preview.chinhSach}</div>
          <div className={`alert ${preview.duocHoan ? 'alert-success' : 'alert-warning'}`} style={{ fontSize: 16 }}>
            Tiền hoàn dự kiến: <strong>{formatMoney(preview.tienHoan)}</strong>{' '}
            {preview.duocHoan
              ? `(hủy trước ${formatDateTime(preview.hanHuyMienPhi)})`
              : `(đã qua hạn hủy miễn phí ${formatDateTime(preview.hanHuyMienPhi)})`}
          </div>
          <Select
            label="Lý do hủy"
            required
            value={maLyDo}
            placeholder="Chọn lý do"
            onChange={(e) => {
              setMaLyDo(e.target.value);
              setError('');
            }}
            options={reasons.map((r) => ({ value: String(r.MaLyDo), label: r.TenLyDo }))}
            error={error}
          />
          <Input label="Ghi chú" multiline rows={2} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} />
          {preview.canPheDuyet && <p className="muted">Khoản hoàn tiền cần chủ homestay phê duyệt.</p>}
        </div>
      )}
    </Modal>
  );
}
