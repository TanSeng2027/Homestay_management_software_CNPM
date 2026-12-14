// MH14 – Nhân viên và phân ca (UC14)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import DatePicker from '../../components/DatePicker';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import staffApi from '../../services/staffApi';
import userApi from '../../services/userApi';
import formatDate from '../../utils/formatDate';
import { formatTime } from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import { addDays, shortDate, todayStr, weekday } from '../../utils/dateOnly';
import { STAFF_ROLES, roleLabel } from '../../constants/approval';
import '../../styles/pages.css';

const EMPTY = { hoTen: '', chucVu: 'LE_TAN', soDienThoai: '', email: '', ngayVaoLam: '', maND: '' };

function Avatar({ name, size = 24 }) {
  const letter = (name || '?').trim().split(/\s+/).pop().charAt(0).toUpperCase();
  return (
    <span style={{ width: size, height: size, borderRadius: '50%', background: '#F0FDFA', color: '#0F766E', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, flex: 'none' }}>
      {letter}
    </span>
  );
}

function StaffTab() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | staff
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [accounts, setAccounts] = useState([]); // tài khoản lễ tân, nhân viên chưa gắn hồ sơ

  const load = useCallback(() => {
    staffApi
      .list(q ? { q } : {})
      .then(({ data }) => setRows(data.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [q]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  function open(staff) {
    setErrors({});
    setEditing(staff || 'new');
    setForm(
      staff
        ? { hoTen: staff.HoTen, chucVu: staff.ChucVu, soDienThoai: staff.SoDienThoai || '', email: staff.Email || '', ngayVaoLam: staff.NgayVaoLam || '', maND: staff.MaND || '' }
        : EMPTY,
    );
    if (!staff) loadAccounts();
  }

  // Tài khoản đăng nhập chỉ chọn khi tạo hồ sơ, từ các tài khoản lễ tân/nhân viên chưa gắn với ai
  async function loadAccounts() {
    try {
      const [lt, nv] = await Promise.all([userApi.list({ maVT: 'LT', pageSize: 100 }), userApi.list({ maVT: 'NV', pageSize: 100 })]);
      const linked = new Set((rows || []).map((s) => s.MaND).filter(Boolean));
      setAccounts([...lt.data, ...nv.data].filter((u) => !linked.has(u.maND)));
    } catch {
      setAccounts([]);
    }
  }

  function pickAccount(maND) {
    const u = accounts.find((a) => a.maND === maND);
    setForm((f) => (u
      ? { ...f, maND, hoTen: f.hoTen || u.hoTen, email: f.email || u.email, soDienThoai: f.soDienThoai || u.soDienThoai || '', chucVu: u.maVT === 'NV' ? 'NHAN_VIEN' : 'LE_TAN' }
      : { ...f, maND: '' }));
  }

  async function save() {
    const e = {};
    if (!form.hoTen.trim()) e.hoTen = 'Nhập họ tên';
    if (form.soDienThoai && !/^0\d{9,10}$/.test(form.soDienThoai)) e.soDienThoai = 'Số điện thoại 10–11 chữ số';
    setErrors(e);
    if (Object.keys(e).length) return;
    const { maND, ...rest } = form;
    const body = { ...rest, hoTen: form.hoTen.trim(), ngayVaoLam: form.ngayVaoLam || null };
    // Tài khoản đăng nhập chỉ gắn lúc tạo, khi sửa không gửi lên
    if (editing === 'new') body.maND = maND || null;
    try {
      if (editing === 'new') await staffApi.create(body);
      else await staffApi.update(editing.MaNV, body);
      toast.success('Đã lưu hồ sơ nhân viên');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function toggleActive(s) {
    try {
      await staffApi.update(s.MaNV, { dangLamViec: !s.DangLamViec });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const set = (name) => (v) => setForm((f) => ({ ...f, [name]: v?.target ? v.target.value : v }));

  return (
    <Card>
      <div className="row-between" style={{ marginBottom: 12 }}>
        <Input placeholder="Tìm tên, mã, SĐT" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button onClick={() => open(null)}>+ Thêm nhân viên</Button>
      </div>
      <Table
        rowKey="MaNV"
        data={rows || []}
        loading={!rows}
        emptyText="Chưa có nhân viên"
        columns={[
          { key: 'MaNV', title: 'Mã NV' },
          { key: 'HoTen', title: 'Họ tên', render: (s) => <span className="row" style={{ gap: 8 }}><Avatar name={s.HoTen} />{s.HoTen}</span> },
          { key: 'ChucVu', title: 'Chức vụ', render: (s) => roleLabel(s.ChucVu) },
          { key: 'SoDienThoai', title: 'SĐT' },
          { key: 'NgayVaoLam', title: 'Ngày vào làm', render: (s) => (s.NgayVaoLam ? formatDate(s.NgayVaoLam) : '—') },
          { key: 'DangLamViec', title: 'Trạng thái', render: (s) => (s.DangLamViec ? 'Đang làm việc' : 'Đã nghỉ') },
          {
            key: 'act',
            title: 'Thao tác',
            render: (s) => (
              <div className="row" style={{ gap: 4 }}>
                <Button size="sm" variant="ghost" onClick={() => open(s)}>Sửa</Button>
                <Button size="sm" variant="ghost" onClick={() => toggleActive(s)}>{s.DangLamViec ? 'Cho nghỉ' : 'Làm lại'}</Button>
              </div>
            ),
          },
        ]}
      />
      <Modal
        open={Boolean(editing)}
        variant="drawer"
        width={480}
        title={editing === 'new' ? 'Thêm nhân viên' : `Sửa ${editing?.MaNV || ''}`}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Hủy</Button>
            <Button onClick={save}>Lưu</Button>
          </>
        }
      >
        <div className="grid">
          <Input label="Họ tên" required value={form.hoTen} onChange={set('hoTen')} error={errors.hoTen} />
          <Select label="Chức vụ" required value={form.chucVu} onChange={set('chucVu')} options={STAFF_ROLES} />
          <Input label="Số điện thoại" value={form.soDienThoai} onChange={set('soDienThoai')} error={errors.soDienThoai} />
          <Input label="Email" value={form.email} onChange={set('email')} />
          <DatePicker label="Ngày vào làm" value={form.ngayVaoLam} onChange={set('ngayVaoLam')} />
          {editing === 'new' ? (
            <Select
              label="Tài khoản đăng nhập"
              value={form.maND}
              onChange={(e) => pickAccount(e.target.value)}
              placeholder="Chưa gắn tài khoản"
              options={accounts.map((u) => ({ value: u.maND, label: `${u.hoTen} – ${u.email}` }))}
              hint="Để nhân viên tự chấm công bằng tài khoản của mình. Tạo tài khoản trước ở mục Tài khoản."
            />
          ) : (
            <Input
              label="Tài khoản đăng nhập"
              value={editing?.MaND ? `${editing.MaND}${editing.Email ? ` – ${editing.Email}` : ''}` : 'Chưa gắn tài khoản'}
              disabled
              hint="Gắn khi tạo hồ sơ, không đổi được."
            />
          )}
        </div>
      </Modal>
    </Card>
  );
}

function ScheduleTab() {
  const [from, setFrom] = useState(todayStr());
  const [data, setData] = useState(null);
  const [warn, setWarn] = useState(null); // { key, message }
  // Cảnh báo phân ca tự ẩn sau 10 giây
  useEffect(() => {
    if (!warn) return undefined;
    const timer = setTimeout(() => setWarn(null), 3000);
    return () => clearTimeout(timer);
  }, [warn]);
  const [dragging, setDragging] = useState(null);
  const [picker, setPicker] = useState(null); // ô đang chọn bằng bấm chuột

  const load = useCallback(() => {
    staffApi
      .schedule(from)
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [from]);

  useEffect(() => {
    load();
  }, [load]);

  async function assign(maNV, maCa, ngay) {
    setWarn(null);
    try {
      await staffApi.assign({ maNV, maCa, ngay });
      load();
    } catch (err) {
      setWarn({ key: `${maCa}|${ngay}`, message: getErrorMessage(err) });
    }
  }

  async function remove(pc) {
    try {
      await staffApi.unassign(pc.MaPC);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function copyWeek() {
    try {
      const { data: res } = await staffApi.copyWeek(data.tuNgay);
      toast.success(`Đã chép ${res.data.soCaDaChep} ca từ tuần trước${res.data.boQua.length ? `, bỏ qua ${res.data.boQua.length} ca trùng/vượt giới hạn` : ''}`);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (!data) return <Skeleton rows={10} />;
  const days = Array.from({ length: 7 }, (_, i) => addDays(data.tuNgay, i));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '240px minmax(0, 1fr)', gap: 24, alignItems: 'start' }}>
      <Card title="Nhân viên">
        <p className="muted" style={{ marginTop: 0 }}>Kéo thả vào ô ca, hoặc bấm ô rồi chọn nhân viên.</p>
        <div className="grid" style={{ gap: 8 }}>
          {data.nhanVien.map((s) => (
            <div
              key={s.MaNV}
              draggable
              onDragStart={() => setDragging(s.MaNV)}
              onDragEnd={() => setDragging(null)}
              className="chip"
              style={{ cursor: 'grab', justifyContent: 'flex-start' }}
            >
              <Avatar name={s.HoTen} />
              <span>
                {s.HoTen}
                <div className="muted" style={{ fontSize: 12 }}>{roleLabel(s.ChucVu)}</div>
              </span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div className="row">
            <Button variant="secondary" onClick={() => setFrom(addDays(data.tuNgay, -7))}>‹ Tuần trước</Button>
            <Button variant="ghost" onClick={() => setFrom(todayStr())}>Tuần này</Button>
            <Button variant="secondary" onClick={() => setFrom(addDays(data.tuNgay, 7))}>Tuần sau ›</Button>
            <span className="muted">{formatDate(data.tuNgay)} – {formatDate(data.denNgay)} · tối đa {data.gioiHanCaNgay} ca/người/ngày</span>
          </div>
          <div className="row">
            <Button variant="secondary" onClick={copyWeek}>Sao chép tuần trước</Button>
            <span className="muted">Mỗi thay đổi được lưu ngay</span>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', minWidth: 900 }}>
            <thead>
              <tr>
                <th style={{ width: 120 }} />
                {days.map((d) => (
                  <th key={d} style={{ padding: 8, fontWeight: 600, background: d === todayStr() ? '#F0FDFA' : undefined }}>
                    {weekday(d)} <span className="muted">{shortDate(d)}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.ca.map((ca) => (
                <tr key={ca.MaCa}>
                  <td style={{ padding: 8, verticalAlign: 'top' }}>
                    <strong>{ca.TenCa}</strong>
                    <div className="muted">{ca.GioBatDau}–{ca.GioKetThuc}</div>
                  </td>
                  {days.map((d) => {
                    const key = `${ca.MaCa}|${d}`;
                    const cell = data.phanCa.filter((p) => p.MaCa === ca.MaCa && p.Ngay === d);
                    const bad = warn?.key === key;
                    return (
                      <td
                        key={key}
                        title={bad ? warn.message : ''}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => dragging && assign(dragging, ca.MaCa, d)}
                        onClick={() => setPicker({ maCa: ca.MaCa, ngay: d, tenCa: ca.TenCa })}
                        style={{ border: `1px solid ${bad ? '#DC2626' : '#E2E8F0'}`, background: bad ? '#FEF2F2' : '#fff', verticalAlign: 'top', padding: 6, height: 96, cursor: 'pointer' }}
                      >
                        {cell.map((p) => (
                          <div key={p.MaPC} className="chip" style={{ padding: '2px 8px', fontSize: 12, margin: '0 0 4px', cursor: 'default' }} onClick={(e) => e.stopPropagation()}>
                            {p.nhanVien?.HoTen}
                            {!p.GioVao && (
                              <button type="button" aria-label="Gỡ" onClick={() => remove(p)} style={{ border: 0, background: 'none', cursor: 'pointer', color: '#64748B' }}>×</button>
                            )}
                          </div>
                        ))}
                        {bad && <div className="error-text" style={{ fontSize: 12 }}>{warn.message}</div>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={Boolean(picker)} width={360} title={picker ? `${picker.tenCa} – ${formatDate(picker.ngay)}` : ''} onClose={() => setPicker(null)}>
        <div className="grid" style={{ gap: 6 }}>
          {data.nhanVien.map((s) => (
            <button
              key={s.MaNV}
              type="button"
              className="list-item"
              style={{ textAlign: 'left' }}
              onClick={() => {
                const p = picker;
                setPicker(null);
                assign(s.MaNV, p.maCa, p.ngay);
              }}
            >
              {s.HoTen} · <span className="muted">{roleLabel(s.ChucVu)}</span>
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

function AttendanceTab() {
  const [range, setRange] = useState({ tuNgay: addDays(todayStr(), -6), denNgay: todayStr() });
  const [rows, setRows] = useState(null);

  useEffect(() => {
    setRows(null);
    staffApi
      .report(range)
      .then(({ data }) => setRows(data.data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setRows([]);
      });
  }, [range]);

  return (
    <Card>
      <div className="row" style={{ marginBottom: 12 }}>
        <DatePicker label="Từ ngày" value={range.tuNgay} onChange={(v) => setRange((r) => ({ ...r, tuNgay: v }))} />
        <DatePicker label="Đến ngày" value={range.denNgay} onChange={(v) => setRange((r) => ({ ...r, denNgay: v }))} />
      </div>
      <Table
        rowKey="MaPC"
        data={rows || []}
        loading={!rows}
        emptyText="Không có ca trong khoảng này"
        columns={[
          { key: 'Ngay', title: 'Ngày', render: (r) => formatDate(r.Ngay) },
          { key: 'ca', title: 'Ca', render: (r) => `${r.ca?.TenCa} ${r.ca?.GioBatDau}–${r.ca?.GioKetThuc}` },
          { key: 'nv', title: 'Nhân viên', render: (r) => `${r.nhanVien?.HoTen} (${roleLabel(r.nhanVien?.ChucVu)})` },
          { key: 'GioVao', title: 'Giờ vào', render: (r) => (r.GioVao ? formatTime(r.GioVao) : '—') },
          { key: 'GioRa', title: 'Giờ ra', render: (r) => (r.GioRa ? formatTime(r.GioRa) : '—') },
          { key: 'tt', title: 'Trạng thái', render: (r) => (r.TrangThaiChamCong ? <StatusBadge type="attendance" status={r.TrangThaiChamCong} /> : <span className="muted">Chưa chấm công</span>) },
        ]}
      />
    </Card>
  );
}

export default function MH14StaffShiftPage() {
  const [tab, setTab] = useState('schedule');
  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Homestay, phòng &amp; nhân sự</span>
          <span>Nhân viên &amp; phân ca</span>
        </div>
        <h1 className="pg-title">Nhân viên và phân ca</h1>
      </div>
      <div className="tabs">
        {[['staff', 'Hồ sơ nhân viên'], ['schedule', 'Lịch ca'], ['attendance', 'Chấm công']].map(([v, l]) => (
          <button key={v} type="button" className={`tab ${tab === v ? 'active' : ''}`} onClick={() => setTab(v)}>{l}</button>
        ))}
      </div>
      {tab === 'staff' && <StaffTab />}
      {tab === 'schedule' && <ScheduleTab />}
      {tab === 'attendance' && <AttendanceTab />}
    </div>
  );
}
