// MH13 – Xác nhận yêu cầu đặt phòng (UC13)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import bookingApi from '../../services/bookingApi';
import roomApi from '../../services/roomApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import '../../styles/pages.css';

function ChangeRoomModal({ booking, onClose, onChanged }) {
  const [rooms, setRooms] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!booking) return;
    setRooms(null);
    roomApi
      .availability({ ngayNhan: booking.NgayNhan, ngayTra: booking.NgayTra, soKhach: booking.SoNguoiLon + booking.SoTreEm })
      .then(({ data }) => setRooms(data.data.filter((r) => r.MaPhong !== booking.MaPhong)))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setRooms([]);
      });
  }, [booking]);

  async function pick(room) {
    setSaving(true);
    try {
      await bookingApi.changeRoom(booking.MaDP, room.MaPhong);
      toast.success(`Đã đổi đơn ${booking.MaDP} sang phòng ${room.SoPhong} (giữ nguyên giá đã đặt)`);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={Boolean(booking)} title={`Đổi phòng cho đơn ${booking?.MaDP || ''}`} width={560} onClose={onClose}>
      {!rooms ? (
        <Skeleton rows={4} />
      ) : rooms.length === 0 ? (
        <EmptyState title="Không còn phòng phù hợp" description="Không có phòng nào đủ chỗ và trống trong khoảng ngày này." />
      ) : (
        <div className="grid">
          {rooms.map((r) => (
            <button key={r.MaPhong} type="button" className="list-item" disabled={saving} onClick={() => pick(r)}>
              <div className="row-between">
                <span><strong>{r.SoPhong}</strong> – {r.loaiPhong?.TenLoaiPhong} (tối đa {r.SucChua})</span>
                <span className="money">{formatMoney(r.GiaPhong)}/đêm</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

export default function MH13ConfirmBookingPage() {
  const [list, setList] = useState(null);
  const [count, setCount] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [check, setCheck] = useState(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [lyDo, setLyDo] = useState('');
  const [lyDoError, setLyDoError] = useState('');
  const [changing, setChanging] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const { data } = await bookingApi.list({ trangThai: 'CHO_XAC_NHAN', pageSize: 50 });
      setList(data.data);
      setCount(data.meta.counts?.CHO_XAC_NHAN || data.data.length);
      setSelectedId((id) => (data.data.some((b) => b.MaDP === id) ? id : data.data[0]?.MaDP || null));
    } catch (err) {
      toast.error(getErrorMessage(err));
      setList([]);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const loadDetail = useCallback(async (maDP) => {
    setDetail(null);
    setCheck(null);
    try {
      const [d, c] = await Promise.all([bookingApi.get(maDP), bookingApi.availabilityCheck(maDP)]);
      setDetail(d.data.data);
      setCheck(c.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  async function handleConfirm() {
    setBusy(true);
    try {
      await bookingApi.confirm(detail.MaDP);
      toast.success(`Đã xác nhận đơn ${detail.MaDP}`);
      loadList();
    } catch (err) {
      toast.error(getErrorMessage(err));
      loadDetail(detail.MaDP);
    } finally {
      setBusy(false);
    }
  }

  async function handleReject() {
    if (lyDo.trim().length < 3) {
      setLyDoError('Nhập lý do từ chối (ít nhất 3 ký tự)');
      return;
    }
    setBusy(true);
    try {
      await bookingApi.reject(detail.MaDP, lyDo.trim());
      toast.success(`Đã từ chối đơn ${detail.MaDP}`);
      setRejectOpen(false);
      setLyDo('');
      loadList();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const conflict = check && !check.phongTrong;

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Đặt phòng &amp; thanh toán</span>
          <span>Xác nhận đặt phòng</span>
        </div>
        <h1 className="pg-title">Xác nhận yêu cầu đặt phòng</h1>
      </div>

      <div className="tabs">
        <button type="button" className="tab active">
          Chờ xác nhận<span className="count">{count}</span>
        </button>
      </div>

      <div className="split-4-8">
        <div className="grid">
          {!list ? (
            <Skeleton rows={6} />
          ) : list.length === 0 ? (
            <EmptyState title="Không có đơn chờ xác nhận" description="Đơn mới từ website sẽ hiện ở đây." />
          ) : (
            list.map((b) => (
              <button key={b.MaDP} type="button" className={`list-item ${selectedId === b.MaDP ? 'active' : ''}`} onClick={() => setSelectedId(b.MaDP)}>
                <div className="row-between">
                  <strong>{b.MaDP}</strong>
                  <span className="muted">{formatDateTime(b.NgayTao)}</span>
                </div>
                <div style={{ textAlign: 'left', marginTop: 4 }}>{b.khachHang?.HoTen} · {b.phong?.SoPhong}</div>
                <div className="muted" style={{ textAlign: 'left' }}>{formatDate(b.NgayNhan)} → {formatDate(b.NgayTra)}</div>
              </button>
            ))
          )}
        </div>

        {selectedId && (
          <Card title={detail ? `Đơn ${detail.MaDP}` : 'Chi tiết đơn'} extra={detail && <StatusBadge type="booking" status={detail.MaTT} />}>
            {!detail || !check ? (
              <Skeleton rows={8} />
            ) : (
              <div className="grid">
                <dl className="kv">
                  <dt>Khách</dt>
                  <dd>{detail.khachHang?.HoTen} · {detail.khachHang?.SoDienThoai}{detail.khachHang?.Email ? ` · ${detail.khachHang.Email}` : ''}</dd>
                  <dt>Phòng</dt>
                  <dd>{detail.phong?.SoPhong} – {detail.phong?.loaiPhong?.TenLoaiPhong}</dd>
                  <dt>Thời gian</dt>
                  <dd>{formatDate(detail.NgayNhan)} → {formatDate(detail.NgayTra)} ({detail.SoDem} đêm)</dd>
                  <dt>Số khách</dt>
                  <dd>{detail.SoNguoiLon} người lớn{detail.SoTreEm ? `, ${detail.SoTreEm} trẻ em` : ''}</dd>
                  <dt>Tiền phòng</dt>
                  <dd>{formatMoney(detail.TongTienPhong)}</dd>
                  <dt>Tiền cọc đã thanh toán</dt>
                  <dd>
                    <span className="money">{formatMoney(detail.tienCocDaThu)}</span> / yêu cầu {formatMoney(detail.TienCoc)}
                  </dd>
                  <dt>Ghi chú của khách</dt>
                  <dd>{detail.GhiChu || '—'}</dd>
                </dl>

                {detail.tienCocDaThu < detail.TienCoc && (
                  <div className="alert alert-warning">Khách chưa nộp đủ tiền cọc tối thiểu.</div>
                )}
                {conflict ? (
                  <div className="alert alert-error">
                    Phòng {detail.phong?.SoPhong} đã có đơn {check.trungLich.map((c) => c.MaDP).join(', ')} trùng lịch – không thể xác nhận.
                    <div style={{ marginTop: 8 }}>
                      <Button size="sm" onClick={() => setChanging(detail)}>Đổi phòng</Button>
                    </div>
                  </div>
                ) : (
                  <div className="alert alert-success">Phòng trống suốt thời gian lưu trú ✔</div>
                )}

                <div className="row" style={{ justifyContent: 'flex-end' }}>
                  <Button variant="secondary" onClick={() => setChanging(detail)}>Đổi phòng</Button>
                  <Button variant="danger" onClick={() => setRejectOpen(true)} disabled={busy}>Từ chối</Button>
                  <Button onClick={handleConfirm} disabled={busy || conflict}>Xác nhận</Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>

      <Modal
        open={rejectOpen}
        title={`Từ chối đơn ${detail?.MaDP || ''}`}
        width={480}
        onClose={() => setRejectOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectOpen(false)}>Hủy</Button>
            <Button variant="danger" onClick={handleReject} disabled={busy}>Từ chối đơn</Button>
          </>
        }
      >
        <Input
          label="Lý do từ chối"
          required
          multiline
          rows={3}
          value={lyDo}
          onChange={(e) => {
            setLyDo(e.target.value);
            setLyDoError('');
          }}
          error={lyDoError}
        />
        {detail?.tienCocDaThu > 0 && (
          <p className="muted">Khách đã nộp {formatMoney(detail.tienCocDaThu)} tiền cọc. Hệ thống tạo yêu cầu hoàn tiền chờ chủ homestay duyệt.</p>
        )}
      </Modal>

      <ChangeRoomModal
        booking={changing}
        onClose={() => setChanging(null)}
        onChanged={() => {
          setChanging(null);
          loadDetail(selectedId);
          loadList();
        }}
      />
    </div>
  );
}
