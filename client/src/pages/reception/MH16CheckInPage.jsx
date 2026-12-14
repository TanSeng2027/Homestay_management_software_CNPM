// MH16 – Nhận phòng (UC15). ?q=DP000001 để tra cứu sẵn (mở từ MH15, MH37, MH38)
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import bookingApi from '../../services/bookingApi';
import stayApi from '../../services/stayApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import { PATHS } from '../../constants/paths';
import '../../styles/pages.css';

const stepStyle = (done) => ({
  display: 'flex',
  gap: 16,
  padding: 16,
  borderRadius: 8,
  border: `1px solid ${done ? '#86EFAC' : '#E2E8F0'}`,
  background: done ? '#F0FDF4' : '#fff',
});
const StepNo = ({ n, done }) => (
  <span style={{ width: 28, height: 28, flex: 'none', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: done ? '#16A34A' : '#E2E8F0', color: done ? '#fff' : '#0F172A', fontWeight: 600 }}>
    {done ? '✓' : n}
  </span>
);

export default function MH16CheckInPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [results, setResults] = useState(null);
  const [booking, setBooking] = useState(null);

  const [cccd, setCccd] = useState('');
  const [daDoiChieu, setDaDoiChieu] = useState(false);
  const [thuThem, setThuThem] = useState('');
  const [maPTCoc, setMaPTCoc] = useState('TIEN_MAT');
  const [daNhanCoc, setDaNhanCoc] = useState(false);
  const [maPhong, setMaPhong] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const search = useCallback(async (keyword) => {
    if (!keyword.trim()) return;
    setResults(null);
    setBooking(null);
    try {
      const { data } = await bookingApi.list({ q: keyword.trim(), trangThai: 'DA_XAC_NHAN', pageSize: 10 });
      setResults(data.data);
      if (data.data.length === 1) selectBooking(data.data[0].MaDP);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setResults([]);
    }
  }, []);

  useEffect(() => {
    if (params.get('q')) search(params.get('q'));
  }, [params, search]);

  async function selectBooking(maDP) {
    try {
      const [{ data }, sug] = await Promise.all([bookingApi.get(maDP), stayApi.roomSuggestions(maDP)]);
      const b = data.data;
      setBooking(b);
      setCccd(b.khachHang?.CCCD || '');
      setDaDoiChieu(false);
      setDaNhanCoc(false);
      setThuThem(String(Math.max(0, b.TienCoc - b.tienCocDaThu) || ''));
      setMaPhong(String(b.MaPhong));
      setSuggestions(sug.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (!booking && results === null && params.get('q')) return <Skeleton rows={6} />;

  const thieuCoc = booking ? Math.max(0, booking.TienCoc - booking.tienCocDaThu) : 0;
  const bookedRoomReady = booking?.phong?.MaTT === 'SAN_SANG';
  const roomOptions = booking
    ? [
        { value: String(booking.MaPhong), label: `${booking.phong?.SoPhong} (phòng đã đặt)${bookedRoomReady ? '' : ' – chưa sẵn sàng'}` },
        ...suggestions.filter((r) => r.MaPhong !== booking.MaPhong).map((r) => ({ value: String(r.MaPhong), label: `${r.SoPhong} – Sẵn sàng` })),
      ]
    : [];
  const chosenReady = booking && (Number(maPhong) !== booking.MaPhong || bookedRoomReady);
  const cccdOk = /^[A-Za-z0-9]{6,20}$/.test(cccd);
  const step1 = cccdOk && daDoiChieu;
  const step2 = daNhanCoc && (thieuCoc === 0 || Number(thuThem) >= thieuCoc);
  const step3 = Boolean(maPhong) && chosenReady;

  async function handleCheckIn() {
    setSubmitting(true);
    try {
      const body = { maDP: booking.MaDP, cccd, daDoiChieu, daNhanCoc, maPhong: Number(maPhong) };
      if (thieuCoc > 0) body.thuCoc = { soTien: Number(thuThem), maPT: maPTCoc };
      const { data } = await stayApi.checkIn(body);
      toast.success(`Đã nhận phòng ${data.data.phong?.SoPhong} cho ${data.data.khachHang?.HoTen} – hồ sơ ${data.data.MaHoSo}`);
      navigate(PATHS.ROOM_BOARD);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Nhận phòng</span>
        </div>
        <h1 className="pg-title">Nhận phòng</h1>
      </div>

      <Card>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            setParams(q ? { q } : {});
            search(q);
          }}
        >
          <div style={{ flex: 1 }}>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nhập mã đơn, họ tên hoặc số điện thoại" />
          </div>
          <Button type="submit" size="lg">Tra cứu</Button>
        </form>
      </Card>

      {results && results.length === 0 && (
        <EmptyState
          title="Không tìm thấy đơn đã xác nhận"
          description="Kiểm tra lại mã đơn, tên hoặc số điện thoại. Khách vãng lai thì tạo đơn mới."
          action={<Button onClick={() => navigate(PATHS.WALK_IN_BOOKING)}>Tạo đơn mới</Button>}
        />
      )}

      {results && results.length > 1 && !booking && (
        <div className="grid">
          {results.map((b) => (
            <button key={b.MaDP} type="button" className="list-item" onClick={() => selectBooking(b.MaDP)} style={{ textAlign: 'left' }}>
              <strong>{b.MaDP}</strong> – {b.khachHang?.HoTen} – {b.phong?.SoPhong} – {formatDate(b.NgayNhan)}
            </button>
          ))}
        </div>
      )}

      {booking && (
        <>
          <Card>
            <div className="row-between">
              <div>
                <strong style={{ fontSize: 18 }}>{booking.MaDP} – {booking.khachHang?.HoTen}</strong>
                <div className="muted">
                  {booking.khachHang?.SoDienThoai} · {booking.phong?.SoPhong} · {formatDate(booking.NgayNhan)}–{formatDate(booking.NgayTra)} ·{' '}
                  {booking.SoNguoiLon} người lớn{booking.SoTreEm ? `, ${booking.SoTreEm} trẻ em` : ''}
                </div>
              </div>
              <StatusBadge type="booking" status={booking.MaTT} />
            </div>
          </Card>

          <div className="grid">
            <div style={stepStyle(step1)}>
              <StepNo n={1} done={step1} />
              <div className="grid" style={{ flex: 1 }}>
                <strong>Đối chiếu giấy tờ</strong>
                <Input label="CCCD/hộ chiếu" required value={cccd} onChange={(e) => setCccd(e.target.value)} error={cccd && !cccdOk ? 'Gồm 6–20 chữ hoặc số' : ''} />
                <label className="check">
                  <input type="checkbox" checked={daDoiChieu} onChange={(e) => setDaDoiChieu(e.target.checked)} />
                  Đã đối chiếu giấy tờ với khách
                </label>
              </div>
            </div>

            <div style={stepStyle(step2)}>
              <StepNo n={2} done={step2} />
              <div className="grid" style={{ flex: 1 }}>
                <strong>Tiền cọc</strong>
                <span>
                  Đã nộp {formatMoney(booking.tienCocDaThu)} / tối thiểu {formatMoney(booking.TienCoc)}
                </span>
                {thieuCoc > 0 && (
                  <div className="grid cols-2">
                    <Input label={`Thu thêm (còn thiếu ${formatMoney(thieuCoc)})`} type="number" value={thuThem} onChange={(e) => setThuThem(e.target.value)} />
                    <Select
                      label="Phương thức"
                      value={maPTCoc}
                      onChange={(e) => setMaPTCoc(e.target.value)}
                      options={[
                        { value: 'TIEN_MAT', label: 'Tiền mặt' },
                        { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản' },
                      ]}
                    />
                  </div>
                )}
                <label className="check">
                  <input type="checkbox" checked={daNhanCoc} onChange={(e) => setDaNhanCoc(e.target.checked)} />
                  Đã nhận tiền cọc {formatMoney(booking.tienCocDaThu + (thieuCoc > 0 ? Number(thuThem) || 0 : 0))}
                </label>
              </div>
            </div>

            <div style={stepStyle(step3)}>
              <StepNo n={3} done={step3} />
              <div className="grid" style={{ flex: 1 }}>
                <strong>Phòng thực tế</strong>
                <div className="row">
                  <div style={{ minWidth: 280 }}>
                    <Select value={maPhong} onChange={(e) => setMaPhong(e.target.value)} options={roomOptions} />
                  </div>
                  {Number(maPhong) === booking.MaPhong && <StatusBadge type="room" status={booking.phong?.MaTT} />}
                </div>
                {!bookedRoomReady && Number(maPhong) === booking.MaPhong && (
                  <div className="alert alert-warning">
                    Phòng {booking.phong?.SoPhong} chưa sẵn sàng.{' '}
                    {suggestions.length
                      ? `Gợi ý phòng cùng loại: ${suggestions.map((r) => r.SoPhong).join(', ')}.`
                      : 'Không còn phòng cùng loại sẵn sàng, liên hệ nhân viên dọn phòng.'}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => navigate(PATHS.ROOM_BOARD)}>Về sơ đồ phòng</Button>
            <Button size="lg" disabled={!(step1 && step2 && step3) || submitting} onClick={handleCheckIn}>
              Nhận phòng
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
