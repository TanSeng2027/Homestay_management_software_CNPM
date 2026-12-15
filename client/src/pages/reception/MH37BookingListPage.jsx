// MH37 – Danh sách đơn đặt phòng (lễ tân / quản lý)
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import DatePicker from '../../components/DatePicker';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';
import Modal from '../../components/Modal';
import Timeline from '../../components/Timeline';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import bookingApi from '../../services/bookingApi';
import roomApi from '../../services/roomApi';
import formatMoney from '../../utils/formatMoney';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import { shortDate } from '../../utils/dateOnly';
import { PATHS } from '../../constants/paths';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const TABS = [
  { value: '', label: 'Tất cả', countKey: 'TAT_CA' },
  { value: 'CHO_XAC_NHAN', label: 'Chờ xác nhận' },
  { value: 'DA_XAC_NHAN', label: 'Đã xác nhận' },
  { value: 'DANG_O', label: 'Đang lưu trú' },
  { value: 'HOAN_TAT', label: 'Hoàn tất' },
  { value: 'DA_HUY', label: 'Đã hủy' },
];
const SOURCES = { WEBSITE: 'Website', TAI_QUAY: 'Tại quầy', DIEN_THOAI: 'Điện thoại' };
const TX_LABELS = { THU_COC: 'Thu cọc', THANH_TOAN: 'Thanh toán', HOAN_TIEN: 'Hoàn tiền' };
const PAGE_SIZE = 10;

function toCsv(rows) {
  const header = ['Mã đơn', 'Khách', 'SĐT', 'Phòng', 'Nhận', 'Trả', 'Số đêm', 'Số khách', 'Tiền cọc', 'Tổng tiền phòng', 'Nguồn', 'Trạng thái'];
  const lines = rows.map((b) => [
    b.MaDP, b.khachHang?.HoTen, b.khachHang?.SoDienThoai, b.phong?.SoPhong, b.NgayNhan, b.NgayTra, b.SoDem,
    b.SoNguoiLon + b.SoTreEm, b.tienCocDaThu, b.TongTienPhong, SOURCES[b.NguonDat] || b.NguonDat, b.MaTT,
  ]);
  return [header, ...lines].map((cols) => cols.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
}

function downloadCsv(rows) {
  const blob = new Blob([`\uFEFF${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `don-dat-phong-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function BookingDrawer({ maDP, onClose, onChanged }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  // Quản trị viên chỉ xem đơn: ẩn ghi chú, xác nhận, nhận phòng nếu không có quyền
  const canNote = can(CN.DAT_PHONG, ACTION.SUA);
  const canConfirm = can(CN.DAT_PHONG, ACTION.DUYET);
  const canCheckIn = can(CN.LUU_TRU, ACTION.THEM);
  const [booking, setBooking] = useState(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!maDP) return;
    setBooking(null);
    bookingApi
      .get(maDP)
      .then(({ data }) => {
        setBooking(data.data);
        setNote(data.data.GhiChuNoiBo || '');
      })
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [maDP]);

  async function saveNote() {
    try {
      await bookingApi.updateNote(maDP, note);
      toast.success('Đã lưu ghi chú nội bộ');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function confirm() {
    try {
      await bookingApi.confirm(maDP);
      toast.success(`Đã xác nhận đơn ${maDP}`);
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const timeline = booking
    ? [
        ['datLuc', 'Đặt phòng'],
        ['cocLuc', 'Nộp cọc'],
        ['xacNhanLuc', 'Xác nhận'],
        ['nhanPhongLuc', 'Nhận phòng'],
        ['traPhongLuc', 'Trả phòng'],
        ['huyLuc', 'Hủy đơn'],
      ]
        .filter(([key]) => booking.moc[key])
        .map(([key, title]) => ({ time: formatDateTime(booking.moc[key]), title }))
    : [];

  return (
    <Modal open={Boolean(maDP)} variant="drawer" width={560} title={`Đơn ${maDP || ''}`} onClose={onClose}>
      {!booking ? (
        <Skeleton rows={10} />
      ) : (
        <div className="grid">
          <StatusBadge type="booking" status={booking.MaTT} />
          <dl className="kv" style={{ gridTemplateColumns: '130px 1fr' }}>
            <dt>Khách</dt>
            <dd>{booking.khachHang?.HoTen} · {booking.khachHang?.SoDienThoai}</dd>
            <dt>Phòng</dt>
            <dd>{booking.phong?.SoPhong} – {booking.phong?.loaiPhong?.TenLoaiPhong}</dd>
            <dt>Nhận – trả</dt>
            <dd>{shortDate(booking.NgayNhan)} – {shortDate(booking.NgayTra)} ({booking.SoDem} đêm)</dd>
            <dt>Số khách</dt>
            <dd>{booking.SoNguoiLon} người lớn{booking.SoTreEm ? `, ${booking.SoTreEm} trẻ em` : ''}</dd>
            <dt>Tiền phòng</dt>
            <dd>{formatMoney(booking.TongTienPhong)}</dd>
            <dt>Cọc đã thu</dt>
            <dd>{formatMoney(booking.tienCocDaThu)}</dd>
            <dt>Nguồn</dt>
            <dd>{SOURCES[booking.NguonDat]}</dd>
          </dl>

          <h4 style={{ margin: '8px 0 0' }}>Dòng thời gian</h4>
          <Timeline items={timeline} />

          <h4 style={{ margin: '8px 0 0' }}>Giao dịch liên quan</h4>
          {booking.giaoDichs.length === 0 ? (
            <p className="muted">Chưa có giao dịch.</p>
          ) : (
            booking.giaoDichs.map((g) => (
              <div key={g.MaGD} className="row-between" style={{ fontSize: 14 }}>
                <span>{g.MaGD} · {TX_LABELS[g.MaLoaiGD]} · {formatDateTime(g.ThoiGian)}</span>
                <strong>{g.MaLoaiGD === 'HOAN_TIEN' ? '−' : ''}{formatMoney(g.SoTien)}</strong>
              </div>
            ))
          )}

          <Input label="Ghi chú nội bộ" multiline rows={3} value={note} onChange={(e) => setNote(e.target.value)} disabled={!canNote} />
          {(canNote || canConfirm || canCheckIn) && (
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              {canNote && <Button variant="secondary" onClick={saveNote}>Lưu ghi chú</Button>}
              {canConfirm && booking.MaTT === 'CHO_XAC_NHAN' && <Button onClick={confirm}>Xác nhận</Button>}
              {canCheckIn && booking.MaTT === 'DA_XAC_NHAN' && (
                <Button onClick={() => navigate(`/le-tan/nhan-phong?q=${booking.MaDP}`)}>Nhận phòng</Button>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function MH37BookingListPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  // ?q= từ ô "Tìm nhanh" trên thanh trên cùng
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState('');
  const [filters, setFilters] = useState({ q: searchParams.get('q') || '', tuNgay: '', denNgay: '', maLoaiPhong: '', nguonDat: '' });
  useEffect(() => {
    const q = searchParams.get('q') || '';
    setFilters((f) => (f.q === q ? f : { ...f, q }));
  }, [searchParams]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ rows: [], counts: {}, total: 0 });
  const [loading, setLoading] = useState(true);
  const [types, setTypes] = useState([]);
  const [selected, setSelected] = useState([]);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    roomApi.listTypes().then(({ data }) => setTypes(data.data)).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, pageSize: PAGE_SIZE, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
      if (tab) params.trangThai = tab;
      const { data } = await bookingApi.list(params);
      setResult({ rows: data.data, counts: data.meta.counts || {}, total: data.meta.total });
      setSelected([]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name) => (value) => {
    setPage(1);
    setFilters((f) => ({ ...f, [name]: value?.target ? value.target.value : value }));
  };

  const toggleRow = (maDP) => setSelected((s) => (s.includes(maDP) ? s.filter((x) => x !== maDP) : [...s, maDP]));

  // Cột chọn chỉ dùng để xuất Excel nhiều đơn: không có quyền xuất thì bỏ cột
  const canExport = can(CN.DAT_PHONG, ACTION.XUAT);
  const columns = [
    canExport && {
      key: 'chon',
      title: (
        <input
          type="checkbox"
          aria-label="Chọn tất cả"
          checked={result.rows.length > 0 && selected.length === result.rows.length}
          onChange={(e) => setSelected(e.target.checked ? result.rows.map((r) => r.MaDP) : [])}
        />
      ),
      render: (b) => (
        <input type="checkbox" checked={selected.includes(b.MaDP)} onClick={(e) => e.stopPropagation()} onChange={() => toggleRow(b.MaDP)} />
      ),
    },
    { key: 'MaDP', title: 'Mã đơn', render: (b) => <strong>{b.MaDP}</strong> },
    { key: 'khach', title: 'Khách', render: (b) => b.khachHang?.HoTen },
    { key: 'sdt', title: 'SĐT', render: (b) => b.khachHang?.SoDienThoai },
    { key: 'phong', title: 'Phòng', render: (b) => b.phong?.SoPhong },
    { key: 'ngay', title: 'Nhận – Trả', render: (b) => `${shortDate(b.NgayNhan)}–${shortDate(b.NgayTra)}` },
    { key: 'SoDem', title: 'Số đêm', align: 'center' },
    { key: 'soKhach', title: 'Số khách', align: 'center', render: (b) => b.SoNguoiLon + b.SoTreEm },
    { key: 'coc', title: 'Tiền cọc', align: 'right', render: (b) => formatMoney(b.tienCocDaThu) },
    { key: 'tong', title: 'Tổng tiền phòng', align: 'right', render: (b) => formatMoney(b.TongTienPhong) },
    { key: 'nguon', title: 'Nguồn', render: (b) => SOURCES[b.NguonDat] },
    { key: 'MaTT', title: 'Trạng thái', render: (b) => <StatusBadge type="booking" status={b.MaTT} /> },
  ];

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Đặt phòng &amp; thanh toán</span>
          <span>Danh sách đơn</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Danh sách đơn đặt phòng</h1>
          <div className="pg-actions">
            {canExport && (
              <Button
                variant="secondary"
                title="Tệp CSV, mở được bằng Excel"
                onClick={() => downloadCsv(selected.length ? result.rows.filter((r) => selected.includes(r.MaDP)) : result.rows)}
              >
                Xuất CSV (Excel){selected.length ? ` (${selected.length})` : ''}
              </Button>
            )}
            {can(CN.DAT_PHONG_TRUC_TUYEN, ACTION.THEM) && (
              <Button onClick={() => navigate(PATHS.WALK_IN_BOOKING)}>+ Đặt phòng tại quầy</Button>
            )}
          </div>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.label}
            type="button"
            className={`tab ${tab === t.value ? 'active' : ''}`}
            onClick={() => {
              setTab(t.value);
              setPage(1);
            }}
          >
            {t.label}
            <span className="count">{result.counts[t.countKey || t.value] || 0}</span>
          </button>
        ))}
      </div>

      <Card>
        <div className="row" style={{ marginBottom: 16 }}>
          <Input placeholder="Mã đơn, tên khách, SĐT" value={filters.q} onChange={setFilter('q')} />
          <DatePicker label="Nhận từ" value={filters.tuNgay} onChange={setFilter('tuNgay')} />
          <DatePicker label="đến" value={filters.denNgay} onChange={setFilter('denNgay')} />
          <Select
            value={filters.maLoaiPhong}
            onChange={setFilter('maLoaiPhong')}
            options={[{ value: '', label: 'Tất cả loại phòng' }, ...types.map((t) => ({ value: String(t.MaLoaiPhong), label: t.TenLoaiPhong }))]}
          />
          <Select
            value={filters.nguonDat}
            onChange={setFilter('nguonDat')}
            options={[{ value: '', label: 'Mọi nguồn đặt' }, ...Object.entries(SOURCES).map(([value, label]) => ({ value, label }))]}
          />
        </div>
        <Table columns={columns.filter(Boolean)} data={result.rows} rowKey="MaDP" loading={loading} onRowClick={(b) => setOpenId(b.MaDP)} emptyText="Không có đơn phù hợp" />
        <div style={{ marginTop: 16 }}>
          <Pagination page={page} pageSize={PAGE_SIZE} total={result.total} onChange={setPage} />
        </div>
      </Card>

      <BookingDrawer
        maDP={openId}
        onClose={() => setOpenId(null)}
        onChanged={() => {
          setOpenId(null);
          load();
        }}
      />
    </div>
  );
}
