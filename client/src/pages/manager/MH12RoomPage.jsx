// MH12 – Phòng và lịch phòng (UC12)
import { useCallback, useEffect, useMemo, useState } from 'react';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import Card from '../../components/Card';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import roomApi from '../../services/roomApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import { addDays, nightsBetween, shortDate, todayStr, weekday } from '../../utils/dateOnly';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const ROOM_STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'SAN_SANG', label: 'Sẵn sàng' },
  { value: 'DANG_CO_KHACH', label: 'Đang có khách' },
  { value: 'CHO_DON', label: 'Chờ dọn' },
  { value: 'DANG_DON', label: 'Đang dọn' },
  { value: 'BAO_TRI', label: 'Bảo trì' },
];

// Màu thanh đơn trên lịch theo trạng thái đơn (giống badge)
const BAR_COLORS = {
  CHO_XAC_NHAN: '#D97706',
  DA_XAC_NHAN: '#2563EB',
  DANG_O: '#7C3AED',
  HOAN_TAT: '#16A34A',
};
const BAR_LABELS = { CHO_XAC_NHAN: 'Chờ xác nhận', DA_XAC_NHAN: 'Đã xác nhận', DANG_O: 'Đang lưu trú', HOAN_TAT: 'Hoàn tất' };
const DAYS = 14;

const EMPTY_ROOM = { soPhong: '', maLoaiPhong: '', tang: '', sucChua: '', giaPhong: '', moTa: '' };

function validateRoom(f) {
  const e = {};
  if (!/^[A-Za-z0-9-]{2,10}$/.test(f.soPhong.trim())) e.soPhong = 'Mã phòng 2–10 ký tự, ví dụ P101';
  if (!f.maLoaiPhong) e.maLoaiPhong = 'Chọn loại phòng';
  if (!(Number(f.sucChua) > 0)) e.sucChua = 'Sức chứa phải lớn hơn 0';
  if (!(Number(f.giaPhong) > 0)) e.giaPhong = 'Giá/đêm phải lớn hơn 0';
  return e;
}

function RoomDrawer({ open, room, types, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_ROOM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      room
        ? {
            soPhong: room.SoPhong,
            maLoaiPhong: String(room.MaLoaiPhong),
            tang: String(room.Tang ?? ''),
            sucChua: String(room.SucChua),
            giaPhong: String(room.GiaPhong),
            moTa: room.MoTa || '',
          }
        : EMPTY_ROOM,
    );
  }, [open, room]);

  const set = (name) => (e) => {
    const value = e.target.value;
    setForm((f) => {
      const next = { ...f, [name]: value };
      // Chọn loại phòng thì điền sẵn sức chứa và giá cơ bản
      if (name === 'maLoaiPhong' && !room) {
        const type = types.find((t) => String(t.MaLoaiPhong) === value);
        if (type) {
          next.sucChua = String(type.SucChua);
          next.giaPhong = String(type.GiaCoBan);
        }
      }
      return next;
    });
  };

  async function handleSave() {
    const errs = validateRoom(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = {
      soPhong: form.soPhong.trim().toUpperCase(),
      maLoaiPhong: Number(form.maLoaiPhong),
      sucChua: Number(form.sucChua),
      giaPhong: Number(form.giaPhong),
      moTa: form.moTa,
      ...(form.tang !== '' ? { tang: Number(form.tang) } : {}),
    };
    setSaving(true);
    try {
      if (room) await roomApi.update(room.MaPhong, body);
      else await roomApi.create(body);
      toast.success(room ? `Đã cập nhật phòng ${body.soPhong}` : `Đã thêm phòng ${body.soPhong}`);
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      variant="drawer"
      width={480}
      title={room ? `Sửa phòng ${room.SoPhong}` : 'Thêm phòng'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={handleSave} disabled={saving}>Lưu</Button>
        </>
      }
    >
      <div className="grid">
        <Input label="Mã phòng" required value={form.soPhong} onChange={set('soPhong')} error={errors.soPhong} placeholder="P101" />
        <Select
          label="Loại phòng"
          required
          value={form.maLoaiPhong}
          onChange={set('maLoaiPhong')}
          error={errors.maLoaiPhong}
          placeholder="Chọn loại phòng"
          options={types.map((t) => ({ value: String(t.MaLoaiPhong), label: t.TenLoaiPhong }))}
        />
        <div className="grid cols-2">
          <Input label="Sức chứa" required type="number" min={1} value={form.sucChua} onChange={set('sucChua')} error={errors.sucChua} />
          <Input label="Tầng" type="number" min={0} value={form.tang} onChange={set('tang')} placeholder="Tự lấy từ mã phòng" />
        </div>
        <Input label="Giá/đêm (đồng)" required type="number" min={1} value={form.giaPhong} onChange={set('giaPhong')} error={errors.giaPhong} />
        <Input label="Mô tả" multiline rows={3} value={form.moTa} onChange={set('moTa')} />
      </div>
    </Modal>
  );
}

function RoomListTab() {
  const { can } = useAuth();
  // Lễ tân, nhân viên chỉ xem phòng
  const canCreate = can(CN.PHONG, ACTION.THEM);
  const canEdit = can(CN.PHONG, ACTION.SUA);
  const [rooms, setRooms] = useState([]);
  const [types, setTypes] = useState([]);
  const [filters, setFilters] = useState({ maLoaiPhong: '', trangThai: '', q: '' });
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState({ open: false, room: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const [roomRes, typeRes] = await Promise.all([roomApi.list(params), roomApi.listTypes()]);
      setRooms(roomRes.data.data);
      setTypes(typeRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleMaintenance(room) {
    const next = room.MaTT === 'BAO_TRI' ? 'SAN_SANG' : 'BAO_TRI';
    try {
      await roomApi.changeStatus(room.MaPhong, next);
      toast.success(`Phòng ${room.SoPhong}: ${next === 'BAO_TRI' ? 'chuyển sang Bảo trì' : 'đã Sẵn sàng'}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const columns = [
    { key: 'SoPhong', title: 'Mã phòng', render: (r) => <strong>{r.SoPhong}</strong> },
    { key: 'homestay', title: 'Homestay', render: (r) => r.homestay?.TenHomestay || '—' },
    { key: 'loaiPhong', title: 'Loại phòng', render: (r) => r.loaiPhong?.TenLoaiPhong },
    { key: 'Tang', title: 'Tầng', align: 'center' },
    { key: 'SucChua', title: 'Sức chứa', align: 'center' },
    { key: 'GiaPhong', title: 'Giá/đêm', align: 'right', render: (r) => formatMoney(r.GiaPhong) },
    { key: 'MaTT', title: 'Trạng thái', render: (r) => <StatusBadge type="room" status={r.MaTT} /> },
    canEdit && {
      key: 'actions',
      title: 'Thao tác',
      render: (r) => (
        <div className="row" style={{ gap: 8 }}>
          <Button size="sm" variant="ghost" onClick={() => setDrawer({ open: true, room: r })}>Sửa</Button>
          {r.MaTT !== 'DANG_CO_KHACH' && (
            <Button size="sm" variant="ghost" onClick={() => toggleMaintenance(r)}>
              {r.MaTT === 'BAO_TRI' ? 'Hết bảo trì' : 'Bảo trì'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="row-between">
        <div className="row">
          <Input placeholder="Tìm mã phòng" value={filters.q} onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))} />
          <Select
            value={filters.maLoaiPhong}
            onChange={(e) => setFilters((f) => ({ ...f, maLoaiPhong: e.target.value }))}
            options={[{ value: '', label: 'Tất cả loại phòng' }, ...types.map((t) => ({ value: String(t.MaLoaiPhong), label: t.TenLoaiPhong }))]}
          />
          <Select value={filters.trangThai} onChange={(e) => setFilters((f) => ({ ...f, trangThai: e.target.value }))} options={ROOM_STATUS_OPTIONS} />
        </div>
        {canCreate && <Button onClick={() => setDrawer({ open: true, room: null })}>+ Thêm phòng</Button>}
      </div>
      <Table columns={columns.filter(Boolean)} data={rooms} rowKey="MaPhong" loading={loading} emptyText="Chưa có phòng nào" />
      <RoomDrawer
        open={drawer.open}
        room={drawer.room}
        types={types}
        onClose={() => setDrawer({ open: false, room: null })}
        onSaved={() => {
          setDrawer({ open: false, room: null });
          load();
        }}
      />
    </>
  );
}

function CalendarTab() {
  const [from, setFrom] = useState(todayStr());
  const [data, setData] = useState(null);

  useEffect(() => {
    setData(null);
    roomApi
      .calendar({ tuNgay: from, soNgay: DAYS })
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [from]);

  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDays(from, i)), [from]);
  const gridTemplate = `120px repeat(${DAYS}, minmax(56px, 1fr))`;

  return (
    <>
      <div className="row-between">
        <div className="row">
          <Button variant="secondary" onClick={() => setFrom(addDays(from, -7))}>‹ Tuần trước</Button>
          <Button variant="ghost" onClick={() => setFrom(todayStr())}>Hôm nay</Button>
          <Button variant="secondary" onClick={() => setFrom(addDays(from, 7))}>Tuần sau ›</Button>
          <span className="muted">{formatDate(from)} – {formatDate(addDays(from, DAYS - 1))}</span>
        </div>
        <div className="row">
          {Object.entries(BAR_LABELS).map(([code, label]) => (
            <span key={code} className="row" style={{ gap: 6 }}>
              <span style={{ width: 12, height: 12, borderRadius: 3, background: BAR_COLORS[code] }} />
              <span className="muted">{label}</span>
            </span>
          ))}
        </div>
      </div>

      {!data ? (
        <Skeleton rows={10} />
      ) : (
        <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: 8, background: '#fff' }}>
          <div style={{ display: 'grid', gridTemplateColumns: gridTemplate, borderBottom: '1px solid #E2E8F0' }}>
            <div style={{ padding: 8, fontWeight: 600 }}>Phòng</div>
            {days.map((d) => (
              <div key={d} style={{ padding: 8, textAlign: 'center', fontSize: 12, background: d === todayStr() ? '#F0FDFA' : undefined }}>
                <div className="muted">{weekday(d)}</div>
                <div>{shortDate(d)}</div>
              </div>
            ))}
          </div>
          {data.rooms.map((room) => (
            <div key={room.MaPhong} style={{ display: 'grid', gridTemplateColumns: gridTemplate, gridAutoRows: 40, borderBottom: '1px solid #F1F5F9', position: 'relative' }}>
              <div style={{ padding: 8, gridColumn: 1, gridRow: 1, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }} title={room.homestay?.TenHomestay}>
                <strong>{room.SoPhong}</strong> <span className="muted">{room.homestay?.TenHomestay || room.loaiPhong?.TenLoaiPhong}</span>
              </div>
              {room.bookings.map((b) => {
                const start = Math.max(0, nightsBetween(from, b.NgayNhan));
                const end = Math.min(DAYS, nightsBetween(from, b.NgayTra));
                if (end <= start) return null;
                return (
                  <div
                    key={b.MaDP}
                    title={`${b.MaDP} – ${b.khachHang?.HoTen}\n${formatDate(b.NgayNhan)} → ${formatDate(b.NgayTra)}\n${BAR_LABELS[b.MaTT] || b.MaTT}\nSĐT: ${b.khachHang?.SoDienThoai || ''}`}
                    style={{
                      gridColumn: `${start + 2} / ${end + 2}`,
                      gridRow: 1,
                      margin: '6px 2px',
                      borderRadius: 6,
                      background: BAR_COLORS[b.MaTT] || '#94A3B8',
                      color: '#fff',
                      fontSize: 12,
                      padding: '4px 8px',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {b.MaDP} {b.khachHang?.HoTen}, {shortDate(b.NgayNhan)}–{shortDate(b.NgayTra)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function MH12RoomPage() {
  const [tab, setTab] = useState('list');
  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Homestay, phòng &amp; nhân sự</span>
          <span>Phòng</span>
        </div>
        <h1 className="pg-title">Phòng và lịch phòng</h1>
      </div>
      <div className="tabs">
        <button type="button" className={`tab ${tab === 'list' ? 'active' : ''}`} onClick={() => setTab('list')}>Danh sách phòng</button>
        <button type="button" className={`tab ${tab === 'calendar' ? 'active' : ''}`} onClick={() => setTab('calendar')}>Lịch phòng</button>
      </div>
      <Card>{tab === 'list' ? <RoomListTab /> : <CalendarTab />}</Card>
    </div>
  );
}
