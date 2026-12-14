// MH17F – Các tình huống ngoại lệ khi trả phòng (UC16). Hộp thoại mở trên MH17B/MH17C.
import { useState } from 'react';
import Button from '../../../components/Button';
import Input from '../../../components/Input';
import Modal from '../../../components/Modal';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { toast } from '../../../components/Toast';
import checkoutApi from '../../../services/checkoutApi';
import formatMoney from '../../../utils/formatMoney';
import formatDate from '../../../utils/formatDate';
import getErrorMessage from '../../../utils/getErrorMessage';
import formatDuration from '../../../utils/formatDuration';
import { nightsBetween, todayStr } from '../../../utils/dateOnly';

/** 1) Khách trả sớm: tính lại số đêm theo ngày trả thực tế (hôm nay). */
export function EarlyCheckoutDialog({ open, stay, onClose, onDone }) {
  const booked = stay?.datPhong?.SoDem || 1;
  const suggested = stay ? Math.max(1, Math.min(booked, nightsBetween(stay.datPhong.NgayNhan, todayStr()))) : 1;
  const [soDem, setSoDem] = useState(String(suggested));
  const [ghiChu, setGhiChu] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await checkoutApi.updateNights(stay.MaHoSo, { soDem: Number(soDem), ghiChu });
      toast.success(`Đã cập nhật: tính ${soDem}/${booked} đêm`);
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!stay) return null;
  const tienMoi = Number(soDem) * stay.datPhong.DonGia;
  return (
    <Modal
      open={open}
      title="Khách trả phòng sớm"
      width={480}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Đóng</Button>
          <Button onClick={save} disabled={saving}>Cập nhật số đêm</Button>
        </>
      }
    >
      <div className="grid">
        <div className="alert alert-warning">
          Khách trả sớm {booked - Number(soDem)} đêm (dự kiến {formatDate(stay.datPhong.NgayTra)}, thực tế {formatDate(todayStr())})
        </div>
        <Input label="Số đêm tính tiền" type="number" min={1} max={booked} value={soDem} onChange={(e) => setSoDem(e.target.value)} />
        <p className="muted" style={{ margin: 0 }}>
          Tiền phòng tính lại: {soDem} đêm × {formatMoney(stay.datPhong.DonGia)} = <strong>{formatMoney(tienMoi)}</strong> (trước đây {formatMoney(stay.datPhong.TongTienPhong)})
        </p>
        <Input label="Ghi chú" multiline rows={2} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} />
      </div>
    </Modal>
  );
}

/** 2) Quá giờ trả phòng: ghi nhận gia hạn (gửi chủ homestay duyệt) hoặc bỏ qua. */
export function LateCheckoutBanner({ stay, onDone }) {
  const [open, setOpen] = useState(false);
  const [phi, setPhi] = useState('');
  const [ghiChu, setGhiChu] = useState('');
  const [hidden, setHidden] = useState(false);

  if (!stay || !stay.quaGioPhut || hidden) return null;

  async function submit() {
    try {
      await checkoutApi.lateCheckout(stay.MaHoSo, { soPhut: stay.quaGioPhut, phiDeXuat: Number(phi) || 0, ghiChu });
      toast.success('Đã ghi nhận gia hạn, chờ chủ homestay duyệt');
      setOpen(false);
      setHidden(true);
      onDone?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <>
      <div className="alert alert-error row-between">
        <span>Quá giờ trả phòng {stay.phong?.homestay?.GioTraPhong || '12:00'} – {formatDuration(stay.quaGioPhut)}</span>
        <span className="row" style={{ gap: 8 }}>
          <Button size="sm" onClick={() => setOpen(true)}>Ghi nhận gia hạn</Button>
          <Button size="sm" variant="ghost" onClick={() => setHidden(true)}>Bỏ qua</Button>
        </span>
      </div>
      <Modal
        open={open}
        title="Ghi nhận gia hạn trả phòng"
        width={440}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={submit}>Gửi chủ homestay duyệt</Button>
          </>
        }
      >
        <div className="grid">
          <Input label="Phí gia hạn đề xuất (đồng)" type="number" min={0} value={phi} onChange={(e) => setPhi(e.target.value)} hint="Để trống nếu không thu phí" />
          <Input label="Ghi chú" multiline rows={2} value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} placeholder="Khách xin để hành lý tới 15:00" />
        </div>
      </Modal>
    </>
  );
}

/** 3) Đền bù bị chủ homestay từ chối: thông báo, khoản bị gạch và tổng đã tính lại. */
export function CompensationRejectedNotice({ lines = [] }) {
  const rejected = lines.filter((l) => l.loai === 'DEN_BU' && l.trangThai === 'TU_CHOI');
  if (!rejected.length) return null;
  return (
    <div className="alert alert-info">
      Chủ homestay từ chối phí đền bù: {rejected.map((l) => `${l.ten.replace(/^Đền bù: /, '')} (${formatMoney(l.thanhTien)})`).join(', ')}. Khoản này đã bị gạch, tổng được tính lại.
    </div>
  );
}

/** 4) Hủy thao tác trả phòng: hồ sơ quay lại Đang lưu trú, hóa đơn tạm bị hủy. */
export function UndoCheckoutDialog({ open, stay, onClose, onDone }) {
  const [loading, setLoading] = useState(false);
  async function confirm() {
    setLoading(true);
    try {
      await checkoutApi.cancelCheckout(stay.MaHoSo);
      toast.success(`Đã hoàn tác, hồ sơ ${stay.MaHoSo} quay lại Đang lưu trú`);
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }
  return (
    <ConfirmDialog
      open={open}
      danger
      loading={loading}
      title="Hoàn tác trả phòng?"
      message="Hồ sơ quay lại trạng thái Đang lưu trú. Hóa đơn tạm (nếu có) bị hủy, yêu cầu kiểm tra chưa nhận sẽ bị xóa."
      confirmText="Hoàn tác"
      cancelText="Giữ nguyên"
      onConfirm={confirm}
      onCancel={onClose}
    />
  );
}
