// MH17A – Danh sách khách trả phòng hôm nay (UC16, bước 1)
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../../components/Button';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Table from '../../../components/Table';
import StatCard from '../../../components/StatCard';
import EmptyState from '../../../components/EmptyState';
import Skeleton from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { toast } from '../../../components/Toast';
import stayApi from '../../../services/stayApi';
import formatMoney from '../../../utils/formatMoney';
import { formatTime } from '../../../utils/formatDateTime';
import getErrorMessage from '../../../utils/getErrorMessage';
import formatDuration from '../../../utils/formatDuration';
import { PATHS, toPath } from '../../../constants/paths';
import useAuth from '../../../hooks/useAuth';
import { CN, ACTION } from '../../../constants/permissions';
import CheckoutProgress from './CheckoutProgress';
import '../../../styles/pages.css';

const TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'DANG_LUU_TRU', label: 'Chưa kiểm tra' },
  { value: 'DANG_KIEM_TRA', label: 'Đang kiểm tra' },
  { value: 'SAN_SANG_THANH_TOAN', label: 'Sẵn sàng thanh toán' },
  { value: 'DA_TRA_PHONG', label: 'Đã trả' },
];

const fullDate = (d) =>
  new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' })
    .format(new Date(`${d}T12:00:00+07:00`))
    .replace(/^./, (c) => c.toUpperCase());
const dayMonthTime = (v) => {
  const d = new Date(v);
  const dm = new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(d);
  return `${dm} ${formatTime(d)}`;
};

export default function MH17ACheckoutListPage() {
  const navigate = useNavigate();
  const { can } = useAuth();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    stayApi
      .today()
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const key = q.trim().toLowerCase();
    return data.khachDi
      .filter((d) => !tab || d.trangThai === tab)
      .filter((d) => !key || [d.maDP, d.maHoSo, d.khach, d.phong].some((v) => (v || '').toLowerCase().includes(key)))
      .sort((a, b) => Number(a.trangThai === 'DA_TRA_PHONG') - Number(b.trangThai === 'DA_TRA_PHONG'));
  }, [data, tab, q]);

  if (!data) return <Skeleton rows={12} />;

  const s = data.thongKe;
  const requests = data.khachDi.filter((d) => d.ghiChu && d.trangThai !== 'DA_TRA_PHONG');
  const goStay = (d) => navigate(toPath(PATHS.CHECK_OUT_STAY, { maHoSo: d.maHoSo }));
  // Làm thủ tục trả phòng cần quyền sửa lưu trú; người chỉ xem (quản trị viên) chỉ thấy trạng thái
  const canOperate = can(CN.LUU_TRU, ACTION.SUA);
  const canSeeInvoice = can(CN.THANH_TOAN, ACTION.XEM);

  const columns = [
    { key: 'phong', title: 'Phòng', render: (d) => <strong>{d.phong}</strong> },
    { key: 'maHoSo', title: 'Mã hồ sơ' },
    { key: 'khach', title: 'Khách' },
    { key: 'soDienThoai', title: 'SĐT' },
    { key: 'nhanPhong', title: 'Nhận phòng', render: (d) => dayMonthTime(d.nhanPhong) },
    { key: 'traDuKien', title: 'Trả dự kiến', render: (d) => dayMonthTime(d.traDuKien) },
    { key: 'soDem', title: 'Số đêm', align: 'center' },
    { key: 'tienCoc', title: 'Tiền cọc', align: 'right', render: (d) => formatMoney(d.tienCoc) },
    { key: 'dichVu', title: 'Dịch vụ đã dùng', align: 'right', render: (d) => formatMoney(d.dichVu) },
    {
      key: 'trangThai',
      title: 'Trạng thái',
      render: (d) =>
        d.quaGioPhut > 0 ? (
          <span className="row" style={{ gap: 6 }}>
            <StatusBadge type="stay" status={d.trangThai} />
            <span className="error-text">Quá giờ {formatDuration(d.quaGioPhut)}</span>
          </span>
        ) : (
          <StatusBadge type="stay" status={d.trangThai} />
        ),
    },
    {
      key: 'actions',
      title: 'Thao tác',
      render: (d) => {
        if (!canOperate && d.trangThai !== 'DA_TRA_PHONG') return <span className="muted">—</span>;
        if (d.trangThai === 'DANG_LUU_TRU') return <Button size="sm" onClick={() => goStay(d)}>Bắt đầu trả phòng</Button>;
        if (d.trangThai === 'DANG_KIEM_TRA') return <Button size="sm" variant="secondary" onClick={() => goStay(d)}>Xem kiểm tra</Button>;
        if (d.trangThai === 'SAN_SANG_THANH_TOAN')
          return <Button size="sm" onClick={() => navigate(toPath(PATHS.CHECK_OUT_BILL, { maHoSo: d.maHoSo }))}>Lập hóa đơn</Button>;
        if (!canSeeInvoice) return <span className="muted">—</span>;
        return (
          <Button size="sm" variant="ghost" onClick={() => navigate(`${PATHS.INVOICES}?ma=${d.hoaDon?.MaHD || ''}`)}>Xem hóa đơn</Button>
        );
      },
    },
  ];

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Trả phòng</span>
        </div>
        <h1 className="pg-title">Trả phòng – {fullDate(data.ngay)}</h1>
      </div>
      <CheckoutProgress step={0} />

      <div className="grid cols-4">
        <StatCard label="Khách cần trả hôm nay" value={s.khachDi} unit="khách" />
        <StatCard label="Đã trả" value={s.daTra} unit="khách" tone="success" />
        <StatCard label="Đang kiểm tra phòng" value={s.dangKiemTra} unit="phòng" tone={s.dangKiemTra ? 'warning' : 'default'} />
        <StatCard label="Quá giờ trả (12:00)" value={s.quaGio} unit="khách" tone={s.quaGio ? 'danger' : 'default'} />
      </div>

      {data.khachDi.length === 0 ? (
        <EmptyState title="Hôm nay không có khách trả phòng" description="Danh sách sẽ hiện khi có khách đến ngày trả." />
      ) : (
        <div className="split-8-4" style={{ gridTemplateColumns: 'minmax(0, 3fr) minmax(260px, 1fr)' }}>
          <Card>
            <div className="row-between" style={{ marginBottom: 12 }}>
              <div className="tabs" style={{ border: 0 }}>
                {TABS.map((t) => (
                  <button key={t.label} type="button" className={`tab ${tab === t.value ? 'active' : ''}`} onClick={() => setTab(t.value)}>
                    {t.label}
                  </button>
                ))}
              </div>
              <Input placeholder="Mã đơn, tên khách, số phòng" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <Table columns={columns} data={rows} rowKey="maHoSo" emptyText="Không có hồ sơ ở mục này" />
          </Card>
          <Card title="Yêu cầu của khách">
            {requests.length === 0 ? (
              <p className="muted">Chưa có yêu cầu.</p>
            ) : (
              requests.map((d) => (
                <p key={d.maHoSo} style={{ margin: '0 0 8px' }}>
                  <strong>{d.phong}</strong> {d.ghiChu}
                </p>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
