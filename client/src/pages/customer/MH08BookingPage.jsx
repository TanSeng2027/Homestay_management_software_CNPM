// MH08 – Đặt phòng (UC08, BM03). Mở từ MH07 với ?maHomestay=&maPhong=&ngayNhan=&ngayTra=&soNguoiLon=&soTreEm=
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import DatePicker from '../../components/DatePicker';
import NumberStepper from '../../components/NumberStepper';
import Stepper from '../../components/Stepper';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import Skeleton from '../../components/Skeleton';
import { toast } from '../../components/Toast';
import useAuth from '../../hooks/useAuth';
import roomApi from '../../services/roomApi';
import bookingApi from '../../services/bookingApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import { addDays, nightsBetween, todayStr } from '../../utils/dateOnly';
import { PATHS, toPath } from '../../constants/paths';
import '../../styles/pages.css';

const STEPS = ['Chọn phòng', 'Thông tin khách', 'Xác nhận'];
const DEPOSIT_PERCENT = 50; // hiển thị dự kiến; số chính thức do server tính theo TS_DP01
const CANCEL_POLICY = 'Hủy trước 24 giờ so với giờ nhận phòng: hoàn 100% tiền cọc. Hủy trễ hơn: không hoàn cọc.';

function validateGuest(form, room) {
  const e = {};
  if (!form.hoTen.trim()) e.hoTen = 'Vui lòng nhập họ tên';
  if (!/^0\d{9,10}$/.test(form.soDienThoai)) e.soDienThoai = 'Số điện thoại phải có 10–11 chữ số, bắt đầu bằng 0';
  if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Email không hợp lệ';
  if (form.cccd && !/^[A-Za-z0-9]{6,20}$/.test(form.cccd)) e.cccd = 'CCCD/hộ chiếu gồm 6–20 chữ hoặc số';
  if (!form.ngayNhan) e.ngayNhan = 'Chọn ngày nhận';
  if (!form.ngayTra) e.ngayTra = 'Chọn ngày trả';
  else if (form.ngayNhan && form.ngayTra <= form.ngayNhan) e.ngayTra = 'Ngày trả phải sau ngày nhận';
  if (form.ngayNhan && form.ngayNhan < todayStr()) e.ngayNhan = 'Ngày nhận phải từ hôm nay trở đi';
  if (room && form.soNguoiLon + form.soTreEm > room.SucChua) {
    e.soKhach = `Tổng số khách vượt sức chứa phòng (tối đa ${room.SucChua})`;
  }
  return e;
}

export default function MH08BookingPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [step, setStep] = useState(params.get('maPhong') ? 1 : 0);
  const [form, setForm] = useState({
    ngayNhan: params.get('ngayNhan') || todayStr(),
    ngayTra: params.get('ngayTra') || addDays(todayStr(), 1),
    soNguoiLon: Number(params.get('soNguoiLon')) || 1,
    soTreEm: Number(params.get('soTreEm')) || 0,
    hoTen: user?.hoTen || '',
    soDienThoai: user?.soDienThoai || '',
    email: user?.email || '',
    cccd: '',
    ghiChu: '',
  });
  const [rooms, setRooms] = useState(null);
  const [roomId, setRoomId] = useState(Number(params.get('maPhong')) || null);
  const [errors, setErrors] = useState({});
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  const set = (name) => (value) => setForm((f) => ({ ...f, [name]: value?.target ? value.target.value : value }));

  // Lấy danh sách phòng trống theo ngày; phòng đang chọn phải nằm trong danh sách
  useEffect(() => {
    if (!form.ngayNhan || !form.ngayTra || form.ngayTra <= form.ngayNhan) return;
    setRooms(null);
    const query = { ngayNhan: form.ngayNhan, ngayTra: form.ngayTra };
    if (params.get('maHomestay')) query.maHomestay = params.get('maHomestay');
    roomApi
      .availability(query)
      .then(({ data }) => setRooms(data.data))
      .catch((err) => {
        setRooms([]);
        toast.error(getErrorMessage(err));
      });
  }, [form.ngayNhan, form.ngayTra, params]);

  const room = useMemo(() => rooms?.find((r) => r.MaPhong === roomId) || null, [rooms, roomId]);
  const soDem = nightsBetween(form.ngayNhan, form.ngayTra);
  const tienPhong = room ? room.GiaPhong * soDem : 0;
  const tienCoc = Math.min(tienPhong, Math.ceil((tienPhong * DEPOSIT_PERCENT) / 100 / 1000) * 1000);

  function goToConfirm() {
    const errs = validateGuest(form, room);
    if (!room) errs.room = 'Phòng đã chọn không còn trống trong khoảng ngày này, vui lòng chọn phòng khác';
    setErrors(errs);
    if (!Object.keys(errs).length) setStep(2);
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const { data } = await bookingApi.create({
        maPhong: room.MaPhong,
        ngayNhan: form.ngayNhan,
        ngayTra: form.ngayTra,
        soNguoiLon: form.soNguoiLon,
        soTreEm: form.soTreEm,
        ghiChu: form.ghiChu,
        khach: { hoTen: form.hoTen.trim(), soDienThoai: form.soDienThoai, email: form.email, cccd: form.cccd },
      });
      setCreated(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (created) {
    return (
      <div className="pg" style={{ maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
        <Card>
          <div style={{ fontSize: 48, color: '#D97706' }}>⏳</div>
          <h1 className="pg-title">Đơn {created.MaDP} đang chờ xác nhận</h1>
          <div style={{ margin: '12px 0' }}>
            <StatusBadge type="booking" status={created.MaTT} />
          </div>
          <p>
            Vui lòng thanh toán tiền cọc <strong className="money">{formatMoney(created.TienCoc)}</strong> để lễ tân xác nhận đơn.
          </p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <Button variant="secondary" onClick={() => navigate(toPath(PATHS.MY_BOOKING_DETAIL, { maDP: created.MaDP }))}>Xem đơn</Button>
            <Button onClick={() => navigate(`/thanh-toan/${created.MaDP}`)}>Thanh toán tiền cọc</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Trang chủ</span>
          <span>Đặt phòng</span>
        </div>
        <h1 className="pg-title">Đặt phòng</h1>
      </div>
      <Stepper steps={STEPS} current={step} />

      <div className="split-8-4">
        <div className="grid">
          {step === 0 && (
            <Card title="1. Chọn ngày và phòng">
              <div className="grid cols-4" style={{ marginBottom: 16 }}>
                <DatePicker label="Ngày nhận" value={form.ngayNhan} min={todayStr()} onChange={set('ngayNhan')} />
                <DatePicker label="Ngày trả" value={form.ngayTra} min={addDays(form.ngayNhan, 1)} onChange={set('ngayTra')} />
                <NumberStepper label="Người lớn" value={form.soNguoiLon} min={1} max={20} onChange={set('soNguoiLon')} />
                <NumberStepper label="Trẻ em" value={form.soTreEm} min={0} max={20} onChange={set('soTreEm')} />
              </div>
              {!rooms ? (
                <Skeleton rows={4} />
              ) : rooms.length === 0 ? (
                <EmptyState title="Không còn phòng trống" description="Thử đổi ngày nhận/trả phòng" />
              ) : (
                <div className="grid">
                  {rooms.map((r) => {
                    const tooSmall = form.soNguoiLon + form.soTreEm > r.SucChua;
                    return (
                      <button
                        key={r.MaPhong}
                        type="button"
                        disabled={tooSmall}
                        className={`list-item ${roomId === r.MaPhong ? 'active' : ''}`}
                        onClick={() => setRoomId(r.MaPhong)}
                      >
                        <div className="row-between">
                          <div style={{ textAlign: 'left' }}>
                            <strong>{r.SoPhong} – {r.loaiPhong?.TenLoaiPhong}</strong>
                            <div className="muted">Tối đa {r.SucChua} khách{tooSmall ? ' · không đủ chỗ' : ''}</div>
                          </div>
                          <div className="text-right">
                            <div className="money">{formatMoney(r.GiaPhong)}/đêm</div>
                            <div className="muted">Tổng {formatMoney(r.tamTinh)}</div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
                <Button disabled={!room} onClick={() => setStep(1)}>Tiếp tục</Button>
              </div>
            </Card>
          )}

          {step === 1 && (
            <Card title="2. Thông tin khách">
              {errors.room && <div className="alert alert-error" style={{ marginBottom: 16 }}>{errors.room}</div>}
              <div className="grid cols-2">
                <Input label="Họ tên khách" required value={form.hoTen} onChange={set('hoTen')} error={errors.hoTen} />
                <Input label="Số điện thoại" required value={form.soDienThoai} onChange={set('soDienThoai')} error={errors.soDienThoai} />
                <Input label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
                <Input label="CCCD/hộ chiếu" value={form.cccd} onChange={set('cccd')} error={errors.cccd} hint="Xuất trình khi nhận phòng" />
                <DatePicker label="Ngày nhận" required value={form.ngayNhan} min={todayStr()} onChange={set('ngayNhan')} error={errors.ngayNhan} />
                <DatePicker label="Ngày trả" required value={form.ngayTra} min={addDays(form.ngayNhan, 1)} onChange={set('ngayTra')} error={errors.ngayTra} />
                <NumberStepper label="Số người lớn" required value={form.soNguoiLon} min={1} max={20} onChange={set('soNguoiLon')} />
                <NumberStepper label="Số trẻ em" value={form.soTreEm} min={0} max={20} onChange={set('soTreEm')} />
                {errors.soKhach && <div className="error-text span-2">{errors.soKhach}</div>}
                <div className="span-2">
                  <Input label="Ghi chú" multiline rows={2} value={form.ghiChu} onChange={set('ghiChu')} placeholder="Giờ đến dự kiến, yêu cầu thêm…" />
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
                <Button variant="secondary" onClick={() => setStep(0)}>Quay lại</Button>
                <Button onClick={goToConfirm}>Tiếp tục</Button>
              </div>
            </Card>
          )}

          {step === 2 && room && (
            <Card title="3. Xác nhận – Phiếu đặt phòng">
              <dl className="kv">
                <dt>Homestay</dt>
                <dd>{room.homestay?.TenHomestay || 'Homestay Góc Nhỏ'}</dd>
                <dt>Phòng</dt>
                <dd>{room.SoPhong} – {room.loaiPhong?.TenLoaiPhong}</dd>
                <dt>Thời gian</dt>
                <dd>{formatDate(form.ngayNhan)} → {formatDate(form.ngayTra)} ({soDem} đêm)</dd>
                <dt>Số khách</dt>
                <dd>{form.soNguoiLon} người lớn{form.soTreEm ? `, ${form.soTreEm} trẻ em` : ''}</dd>
                <dt>Khách</dt>
                <dd>{form.hoTen} · {form.soDienThoai}{form.email ? ` · ${form.email}` : ''}</dd>
                <dt>Tiền phòng</dt>
                <dd>{formatMoney(tienPhong)}</dd>
                <dt>Tiền cọc ({DEPOSIT_PERCENT}%)</dt>
                <dd className="money">{formatMoney(tienCoc)}</dd>
                <dt>Chính sách hủy</dt>
                <dd>{CANCEL_POLICY}</dd>
              </dl>
              <label className="check" style={{ marginTop: 16 }}>
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                Tôi đồng ý chính sách đặt và hủy phòng
              </label>
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 16 }}>
                <Button variant="secondary" onClick={() => setStep(1)}>Quay lại</Button>
                <Button disabled={!agree || submitting} onClick={handleSubmit}>Xác nhận đặt phòng</Button>
              </div>
            </Card>
          )}
        </div>

        <Card title="Tóm tắt" className="sticky">
          {room ? (
            <dl className="kv" style={{ gridTemplateColumns: '120px 1fr' }}>
              <dt>Phòng</dt>
              <dd>{room.SoPhong} – {room.loaiPhong?.TenLoaiPhong}</dd>
              <dt>Ngày</dt>
              <dd>{formatDate(form.ngayNhan)} → {formatDate(form.ngayTra)}</dd>
              <dt>Tạm tính</dt>
              <dd>{soDem} đêm × {formatMoney(room.GiaPhong)} = <strong>{formatMoney(tienPhong)}</strong></dd>
              <dt>Cọc {DEPOSIT_PERCENT}%</dt>
              <dd className="money">{formatMoney(tienCoc)}</dd>
            </dl>
          ) : (
            <p className="muted">Chưa chọn phòng</p>
          )}
        </Card>
      </div>
    </div>
  );
}
