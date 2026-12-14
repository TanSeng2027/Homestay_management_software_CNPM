// MH42 – Lịch ca của tôi và chấm công (mọi nhân viên, UC14)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import DatePicker from '../../components/DatePicker';
import Modal from '../../components/Modal';
import Table from '../../components/Table';
import StatCard from '../../components/StatCard';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import staffApi from '../../services/staffApi';
import formatDate from '../../utils/formatDate';
import { formatTime } from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import { roleLabel } from '../../constants/approval';
import { todayStr } from '../../utils/dateOnly';
import '../../styles/pages.css';

const SHIFT_COLORS = { SANG: '#0F766E', CHIEU: '#D97706', DEM: '#7C3AED' };
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function MonthCalendar({ month, rows }) {
  const [y, m] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const firstDow = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // 0 = Thứ Hai
  const cells = [...Array(firstDow).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
      {WEEKDAYS.map((w) => (
        <div key={w} className="muted" style={{ textAlign: 'center' }}>{w}</div>
      ))}
      {cells.map((day, i) => {
        if (!day) return <div key={`e${i}`} />;
        const date = `${month}-${String(day).padStart(2, '0')}`;
        const shifts = rows.filter((r) => r.Ngay === date);
        return (
          <div key={date} style={{ minHeight: 64, border: '1px solid #E2E8F0', borderRadius: 6, padding: 4, background: '#fff' }}>
            <div style={{ fontSize: 12 }}>{day}</div>
            {shifts.map((s) => (
              <div key={s.MaPC} style={{ marginTop: 2, fontSize: 11, color: '#fff', borderRadius: 4, padding: '1px 4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', background: SHIFT_COLORS[s.MaCa] || '#64748B' }}>
                {s.ca?.TenCa}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default function MH42MyShiftPage() {
  const [month, setMonth] = useState(todayStr().slice(0, 7));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [clock, setClock] = useState(new Date());
  const [busy, setBusy] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const [shifts, setShifts] = useState([]);
  const [change, setChange] = useState({ ngay: '', maCa: '', lyDo: '' });

  const load = useCallback(() => {
    staffApi
      .mine(month)
      .then(({ data: res }) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [month]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    staffApi.shifts().then(({ data: res }) => setShifts(res.data)).catch(() => {});
    return () => clearInterval(timer);
  }, []);

  async function punch(kind) {
    setBusy(true);
    try {
      const { data: res } = kind === 'in' ? await staffApi.checkIn() : await staffApi.checkOut();
      toast.success(kind === 'in' ? `Vào ca lúc ${formatTime(res.data.GioVao)}` : `Ra ca lúc ${formatTime(res.data.GioRa)}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function sendChange() {
    if (!change.ngay || !change.maCa || change.lyDo.trim().length < 3) {
      toast.error('Chọn ngày, ca và nhập lý do');
      return;
    }
    try {
      await staffApi.shiftChange({ ...change, lyDo: change.lyDo.trim() });
      toast.success('Đã gửi yêu cầu đổi ca cho chủ homestay');
      setChangeOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return <Skeleton rows={10} />;

  const t = data.caHomNay;
  const s = data.tongHop;
  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Cá nhân</span>
          <span>Lịch ca của tôi</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Lịch ca của tôi</h1>
          <Button variant="secondary" onClick={() => setChangeOpen(true)}>Xin đổi ca</Button>
        </div>
        <p className="muted" style={{ margin: 0 }}>{data.nhanVien.HoTen} – {roleLabel(data.nhanVien.ChucVu)}</p>
      </div>

      <Card>
        <div className="row-between">
          <div>
            <div className="muted">Ca hôm nay</div>
            <h2 style={{ margin: '4px 0' }}>{t ? `${t.ca.TenCa} ${t.ca.GioBatDau}–${t.ca.GioKetThuc}` : 'Hôm nay bạn không có ca'}</h2>
            {t?.GioVao && <div>Vào ca lúc {formatTime(t.GioVao)} {t.TrangThaiChamCong && <StatusBadge type="attendance" status={t.TrangThaiChamCong} />}</div>}
            {t?.GioRa && <div>Ra ca lúc {formatTime(t.GioRa)}</div>}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 40, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{clock.toLocaleTimeString('vi-VN', { hour12: false })}</div>
            {t && !t.GioVao && <Button size="lg" disabled={busy} onClick={() => punch('in')}>Chấm công vào ca</Button>}
            {t?.GioVao && !t.GioRa && <Button size="lg" disabled={busy} onClick={() => punch('out')}>Chấm công ra ca</Button>}
          </div>
        </div>
      </Card>

      {/* Số liệu tháng một hàng riêng: để chung cột phải 320px thì 3 thẻ bị tràn ra ngoài màn hình */}
      <div className="grid cols-3">
        <StatCard label="Số ca" value={s.soCa} />
        <StatCard label="Đi trễ" value={s.diTre} tone={s.diTre ? 'warning' : 'default'} />
        <StatCard label="Giờ công" value={s.gioCong} />
      </div>

      {/* Lịch tháng và bảng 7 ngày xếp dọc: bảng 5 cột cần ~520px, đặt ở cột phải 320px sẽ tràn ngang */}
      <div className="grid">
        <Card
          title={`Lịch tháng ${month.slice(5)}/${month.slice(0, 4)}`}
          extra={<Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />}
        >
          <MonthCalendar month={data.thang} rows={data.lichThang} />
          <div className="row" style={{ marginTop: 12 }}>
            {shifts.map((c) => (
              <span key={c.MaCa} className="row" style={{ gap: 6 }}>
                <span style={{ width: 12, height: 12, borderRadius: 3, background: SHIFT_COLORS[c.MaCa] || '#64748B' }} />
                <span className="muted">{c.TenCa}</span>
              </span>
            ))}
          </div>
        </Card>

        <div>
          <Card title="7 ngày gần nhất">
            <Table
              rowKey="MaPC"
              data={data.ganDay}
              emptyText="Chưa có ca"
              columns={[
                { key: 'Ngay', title: 'Ngày', render: (r) => formatDate(r.Ngay).slice(0, 5) },
                { key: 'ca', title: 'Ca', render: (r) => <span style={{ whiteSpace: 'nowrap' }}>{r.ca?.TenCa}</span> },
                { key: 'v', title: 'Vào', render: (r) => (r.GioVao ? formatTime(r.GioVao) : '—') },
                { key: 'r', title: 'Ra', render: (r) => (r.GioRa ? formatTime(r.GioRa) : '—') },
                { key: 't', title: 'Trạng thái', render: (r) => (r.TrangThaiChamCong ? <StatusBadge type="attendance" status={r.TrangThaiChamCong} /> : '—') },
              ]}
            />
          </Card>
        </div>
      </div>

      <Modal
        open={changeOpen}
        title="Xin đổi ca"
        width={420}
        onClose={() => setChangeOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setChangeOpen(false)}>Hủy</Button>
            <Button onClick={sendChange}>Gửi yêu cầu</Button>
          </>
        }
      >
        <div className="grid">
          <DatePicker label="Ngày" value={change.ngay} onChange={(v) => setChange((c) => ({ ...c, ngay: v }))} />
          <Select label="Ca muốn đổi" value={change.maCa} placeholder="Chọn ca" onChange={(e) => setChange((c) => ({ ...c, maCa: e.target.value }))} options={shifts.map((c) => ({ value: c.MaCa, label: `${c.TenCa} ${c.GioBatDau}–${c.GioKetThuc}` }))} />
          <Input label="Lý do" multiline rows={2} value={change.lyDo} onChange={(e) => setChange((c) => ({ ...c, lyDo: e.target.value }))} />
        </div>
      </Modal>
    </div>
  );
}
