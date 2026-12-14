// MH38 – Đặt phòng tại quầy (UC08, lễ tân). ?maKH= để chọn sẵn khách cũ (mở từ MH39)
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import DatePicker from '../../components/DatePicker';
import NumberStepper from '../../components/NumberStepper';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import { toast } from '../../components/Toast';
import roomApi from '../../services/roomApi';
import bookingApi from '../../services/bookingApi';
import customerApi from '../../services/customerApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import { addDays, nightsBetween, todayStr } from '../../utils/dateOnly';
import { PATHS } from '../../constants/paths';
import '../../styles/pages.css';

const DEPOSIT_PERCENT = 50;
const EMPTY_GUEST = { hoTen: '', soDienThoai: '', cccd: '', email: '', quocTich: 'Việt Nam', ghiChu: '' };

export default function MH38WalkInBookingPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [ngayNhan, setNgayNhan] = useState(todayStr());
  const [ngayTra, setNgayTra] = useState(addDays(todayStr(), 1));
  const [soNguoiLon, setSoNguoiLon] = useState(1);
  const [soTreEm, setSoTreEm] = useState(0);
  const [rooms, setRooms] = useState(null);
  const [room, setRoom] = useState(null);

  const [phoneSearch, setPhoneSearch] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [customer, setCustomer] = useState(null); // khách cũ đã chọn
  const [guest, setGuest] = useState(EMPTY_GUEST);

  const [tienCoc, setTienCoc] = useState('');
  const [maPT, setMaPT] = useState('TIEN_MAT');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Phòng trống theo ngày; phòng thiếu sức chứa vẫn hiện nhưng làm mờ
  useEffect(() => {
    setRoom(null);
    if (!ngayNhan || !ngayTra || ngayTra <= ngayNhan) {
      setRooms([]);
      return;
    }
    setRooms(null);
    roomApi
      .availability({ ngayNhan, ngayTra })
      .then(({ data }) => setRooms(data.data))
      .catch((err) => {
        setRooms([]);
        toast.error(getErrorMessage(err));
      });
  }, [ngayNhan, ngayTra]);

  // Mở từ trang khách hàng: chọn sẵn khách
  useEffect(() => {
    const maKH = params.get('maKH');
    if (!maKH) return;
    customerApi.get(maKH).then(({ data }) => setCustomer(data.data)).catch(() => {});
  }, [params]);

  // Gợi ý khách cũ theo số điện thoại
  useEffect(() => {
    if (phoneSearch.length < 4) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(() => {
      customerApi
        .list({ q: phoneSearch, pageSize: 5 })
        .then(({ data }) => setSuggestions(data.data))
        .catch(() => setSuggestions([]));
    }, 300);
    return () => clearTimeout(timer);
  }, [phoneSearch]);

  const soDem = nightsBetween(ngayNhan, ngayTra);
  const tongTien = room ? room.GiaPhong * soDem : 0;
  const cocToiThieu = Math.min(tongTien, Math.ceil((tongTien * DEPOSIT_PERCENT) / 100 / 1000) * 1000);
  const soKhach = soNguoiLon + soTreEm;

  useEffect(() => {
    setTienCoc(cocToiThieu ? String(cocToiThieu) : '');
  }, [cocToiThieu]);

  const setG = (name) => (e) => setGuest((g) => ({ ...g, [name]: e.target.value }));

  function validate() {
    const e = {};
    if (!room) e.room = 'Chọn phòng';
    if (!customer) {
      if (!guest.hoTen.trim()) e.hoTen = 'Nhập họ tên';
      if (!/^0\d{9,10}$/.test(guest.soDienThoai)) e.soDienThoai = 'Số điện thoại phải có 10–11 chữ số';
      if (!/^[A-Za-z0-9]{6,20}$/.test(guest.cccd)) e.cccd = 'Nhập CCCD/hộ chiếu (6–20 ký tự)';
    }
    if (Number(tienCoc) < cocToiThieu) e.tienCoc = `Tiền cọc thấp hơn mức tối thiểu ${formatMoney(cocToiThieu)}`;
    if (Number(tienCoc) > tongTien) e.tienCoc = 'Tiền cọc không được lớn hơn tổng tiền phòng';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(checkInNow) {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const body = {
        maPhong: room.MaPhong,
        ngayNhan,
        ngayTra,
        soNguoiLon,
        soTreEm,
        nguonDat: 'TAI_QUAY',
        ghiChu: guest.ghiChu,
        thuCoc: { soTien: Number(tienCoc), maPT },
        ...(customer ? { maKH: customer.MaKH } : { khach: { ...guest, hoTen: guest.hoTen.trim() } }),
      };
      const { data } = await bookingApi.create(body);
      toast.success(`Đã tạo đơn ${data.data.MaDP} – ${room.SoPhong}`);
      if (checkInNow) navigate(`/le-tan/nhan-phong?q=${data.data.MaDP}`);
      else navigate(PATHS.BOOKING_LIST);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const sortedRooms = useMemo(() => (rooms || []).slice().sort((a, b) => (a.SucChua < soKhach) - (b.SucChua < soKhach)), [rooms, soKhach]);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Đặt phòng &amp; thanh toán</span>
          <span>Đặt phòng tại quầy</span>
        </div>
        <h1 className="pg-title">Đặt phòng tại quầy</h1>
      </div>

      <div className="split-8-4">
        <div className="grid">
          <Card title="1. Chọn thời gian & phòng">
            <div className="grid cols-4" style={{ marginBottom: 16 }}>
              <DatePicker label="Ngày nhận" value={ngayNhan} min={todayStr()} onChange={setNgayNhan} />
              <DatePicker label="Ngày trả" value={ngayTra} min={addDays(ngayNhan, 1)} onChange={setNgayTra} error={ngayTra <= ngayNhan ? 'Ngày trả phải sau ngày nhận' : ''} />
              <NumberStepper label="Người lớn" value={soNguoiLon} min={1} max={20} onChange={setSoNguoiLon} />
              <NumberStepper label="Trẻ em" value={soTreEm} min={0} max={20} onChange={setSoTreEm} />
            </div>
            {errors.room && <div className="error-text" style={{ marginBottom: 8 }}>{errors.room}</div>}
            {!rooms ? (
              <Skeleton rows={3} />
            ) : rooms.length === 0 ? (
              <EmptyState title="Không còn phòng trống" description="Đổi ngày hoặc số khách" />
            ) : (
              <div className="grid cols-3">
                {sortedRooms.map((r) => {
                  const tooSmall = r.SucChua < soKhach;
                  return (
                    <button
                      key={r.MaPhong}
                      type="button"
                      disabled={tooSmall}
                      className={`list-item ${room?.MaPhong === r.MaPhong ? 'active' : ''}`}
                      onClick={() => setRoom(r)}
                      style={{ textAlign: 'left' }}
                    >
                      <strong>{r.SoPhong}</strong> {r.loaiPhong?.TenLoaiPhong}
                      {r.homestay && <div className="muted" style={{ fontSize: 12 }}>{r.homestay.TenHomestay}</div>}
                      <div className="money">{formatMoney(r.GiaPhong)}</div>
                      <div className="muted">Tối đa {r.SucChua} khách{tooSmall ? ' – không đủ chỗ' : ''}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card title="2. Thông tin khách">
            {customer ? (
              <div className="row-between list-item active" style={{ cursor: 'default' }}>
                <div>
                  <strong>{customer.MaKH} – {customer.HoTen}</strong>
                  <div className="muted">{customer.SoDienThoai} · đã ở {customer.soLanLuuTru} lần</div>
                </div>
                <Button variant="ghost" onClick={() => setCustomer(null)}>Đổi khách</Button>
              </div>
            ) : (
              <>
                <Input label="Tìm khách cũ theo số điện thoại" value={phoneSearch} onChange={(e) => setPhoneSearch(e.target.value)} placeholder="0901…" />
                {suggestions.length > 0 && (
                  <div className="grid" style={{ margin: '8px 0 16px' }}>
                    {suggestions.map((c) => (
                      <button key={c.MaKH} type="button" className="list-item" style={{ textAlign: 'left' }} onClick={() => setCustomer(c)}>
                        {c.MaKH} – {c.HoTen} – {c.SoDienThoai} – đã ở {c.soLanLuuTru} lần
                      </button>
                    ))}
                  </div>
                )}
                <p className="muted">Hoặc nhập khách mới:</p>
                <div className="grid cols-2">
                  <Input label="Họ tên" required value={guest.hoTen} onChange={setG('hoTen')} error={errors.hoTen} />
                  <Input label="SĐT" required value={guest.soDienThoai} onChange={setG('soDienThoai')} error={errors.soDienThoai} />
                  <Input label="CCCD/hộ chiếu" required value={guest.cccd} onChange={setG('cccd')} error={errors.cccd} />
                  <Input label="Email" value={guest.email} onChange={setG('email')} />
                  <Input label="Quốc tịch" value={guest.quocTich} onChange={setG('quocTich')} />
                  <Input label="Ghi chú" value={guest.ghiChu} onChange={setG('ghiChu')} />
                </div>
              </>
            )}
          </Card>

          <Card title="3. Thanh toán cọc">
            <div className="grid cols-3">
              <div>
                <div className="muted">Tổng tiền phòng</div>
                <strong>{formatMoney(tongTien)}</strong>
              </div>
              <div>
                <div className="muted">Cọc tối thiểu {DEPOSIT_PERCENT}%</div>
                <strong className="money">{formatMoney(cocToiThieu)}</strong>
              </div>
              <Input label="Tiền cọc thực thu" type="number" min={0} value={tienCoc} onChange={(e) => setTienCoc(e.target.value)} error={errors.tienCoc} />
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <span className="muted">Phương thức:</span>
              {[['TIEN_MAT', 'Tiền mặt'], ['CHUYEN_KHOAN', 'Chuyển khoản']].map(([value, label]) => (
                <button key={value} type="button" className={`chip ${maPT === value ? 'active' : ''}`} onClick={() => setMaPT(value)}>{label}</button>
              ))}
            </div>
          </Card>
        </div>

        <Card title="Tóm tắt đơn" className="sticky">
          <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
            <dt>Phòng</dt>
            <dd>{room ? `${room.SoPhong} – ${room.loaiPhong?.TenLoaiPhong}${room.homestay ? ` (${room.homestay.TenHomestay})` : ''}` : '—'}</dd>
            <dt>Thời gian</dt>
            <dd>{formatDate(ngayNhan)} → {formatDate(ngayTra)} ({soDem} đêm)</dd>
            <dt>Số khách</dt>
            <dd>{soNguoiLon} người lớn{soTreEm ? `, ${soTreEm} trẻ em` : ''}</dd>
            <dt>Khách</dt>
            <dd>{customer ? customer.HoTen : guest.hoTen || '—'}</dd>
            <dt>Tiền phòng</dt>
            <dd>{formatMoney(tongTien)}</dd>
            <dt>Thu cọc</dt>
            <dd className="money">{formatMoney(Number(tienCoc) || 0)}</dd>
          </dl>
          <div className="grid" style={{ marginTop: 16 }}>
            <Button size="lg" variant="secondary" disabled={submitting} onClick={() => submit(false)}>Tạo đơn</Button>
            <Button size="lg" disabled={submitting || ngayNhan !== todayStr()} onClick={() => submit(true)}>Tạo đơn &amp; nhận phòng ngay</Button>
            {ngayNhan !== todayStr() && <span className="muted">Nhận phòng ngay chỉ dùng khi ngày nhận là hôm nay.</span>}
          </div>
        </Card>
      </div>
    </div>
  );
}
