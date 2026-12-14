// MH23 – Giao dịch và đối soát (UC22)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import DatePicker from '../../components/DatePicker';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import transactionApi from '../../services/transactionApi';
import formatMoney from '../../utils/formatMoney';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import { addDays, todayStr } from '../../utils/dateOnly';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const TYPES = [
  { value: '', label: 'Mọi loại giao dịch' },
  { value: 'THU_COC', label: 'Thu cọc' },
  { value: 'THANH_TOAN', label: 'Thanh toán' },
  { value: 'HOAN_TIEN', label: 'Hoàn tiền' },
];
const METHODS = [
  { value: '', label: 'Mọi phương thức' },
  { value: 'TIEN_MAT', label: 'Tiền mặt' },
  { value: 'CHUYEN_KHOAN', label: 'Chuyển khoản' },
  { value: 'VI_DIEN_TU', label: 'Ví điện tử' },
];
const RECONCILE = [
  { value: '', label: 'Mọi trạng thái đối soát' },
  { value: 'CHO_DOI_SOAT', label: 'Chưa đối soát' },
  { value: 'DA_KHOP', label: 'Khớp' },
  { value: 'SAI_LECH', label: 'Sai lệch' },
];
const label = (list, v) => list.find((x) => x.value === v)?.label || v;
const PAGE_SIZE = 20;

function TransactionsTab() {
  const { can } = useAuth();
  // Đối soát (đánh dấu khớp/sai lệch) cần quyền sửa giao dịch (lễ tân); quản trị viên chỉ xem
  const canReconcile = can(CN.GIAO_DICH, ACTION.SUA);
  const [filters, setFilters] = useState({ tuNgay: addDays(todayStr(), -30), denNgay: todayStr(), loai: '', maPT: '', trangThaiDoiSoat: '', q: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], total: 0, tongHop: { tongThu: 0, tongHoan: 0, soSaiLech: 0 } });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);
  const [noteFor, setNoteFor] = useState(null); // danh sách mã giao dịch đánh dấu sai lệch
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, pageSize: PAGE_SIZE, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
      const { data: res } = await transactionApi.list(params);
      setData({ rows: res.data, total: res.meta.total, tongHop: res.meta.tongHop });
      setSelected([]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (name) => (v) => {
    setPage(1);
    setFilters((f) => ({ ...f, [name]: v?.target ? v.target.value : v }));
  };

  async function mark(maGDs, trangThai, ghiChu) {
    try {
      await transactionApi.reconcile(maGDs, trangThai, ghiChu);
      toast.success(trangThai === 'DA_KHOP' ? `Đã đánh dấu khớp ${maGDs.length} giao dịch` : 'Đã ghi nhận sai lệch');
      load();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  }

  async function submitNote() {
    if (!note.trim()) {
      setNoteError('Nhập ghi chú sai lệch');
      return;
    }
    if (await mark(noteFor, 'SAI_LECH', note.trim())) setNoteFor(null);
  }

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const columns = [
    canReconcile && {
      key: 'chon',
      title: <input type="checkbox" aria-label="Chọn tất cả" checked={data.rows.length > 0 && selected.length === data.rows.length} onChange={(e) => setSelected(e.target.checked ? data.rows.map((r) => r.MaGD) : [])} />,
      render: (r) => <input type="checkbox" checked={selected.includes(r.MaGD)} onChange={() => toggle(r.MaGD)} />,
    },
    { key: 'MaGD', title: 'Mã GD', render: (r) => <strong>{r.MaGD}</strong> },
    { key: 'ThoiGian', title: 'Thời gian', render: (r) => formatDateTime(r.ThoiGian) },
    { key: 'ref', title: 'Mã đơn/Hóa đơn', render: (r) => r.MaHD || r.MaDP },
    { key: 'MaLoaiGD', title: 'Loại', render: (r) => label(TYPES, r.MaLoaiGD) },
    { key: 'MaPT', title: 'Phương thức', render: (r) => label(METHODS, r.MaPT) },
    { key: 'SoTien', title: 'Số tiền', align: 'right', render: (r) => (r.MaLoaiGD === 'HOAN_TIEN' ? `−${formatMoney(r.SoTien)}` : formatMoney(r.SoTien)) },
    {
      key: 'TrangThaiDoiSoat',
      title: 'Đối soát',
      render: (r) => (
        <span title={r.GhiChuDoiSoat || ''}>
          <StatusBadge type="reconcile" status={r.TrangThaiDoiSoat} />
        </span>
      ),
    },
    canReconcile && {
      key: 'actions',
      title: 'Thao tác',
      render: (r) => (
        <div className="row" style={{ gap: 4 }}>
          {r.TrangThaiDoiSoat !== 'DA_KHOP' && <Button size="sm" variant="ghost" onClick={() => mark([r.MaGD], 'DA_KHOP')}>Khớp</Button>}
          <Button size="sm" variant="ghost" onClick={() => { setNoteFor([r.MaGD]); setNote(r.GhiChuDoiSoat || ''); setNoteError(''); }}>Sai lệch</Button>
        </div>
      ),
    },
  ];

  const t = data.tongHop;
  return (
    <div className="grid">
      <Card>
        <div className="row">
          <DatePicker label="Từ ngày" value={filters.tuNgay} onChange={setFilter('tuNgay')} />
          <DatePicker label="Đến ngày" value={filters.denNgay} onChange={setFilter('denNgay')} />
          <Select label="Loại giao dịch" value={filters.loai} onChange={setFilter('loai')} options={TYPES} />
          <Select label="Phương thức" value={filters.maPT} onChange={setFilter('maPT')} options={METHODS} />
          <Select label="Trạng thái đối soát" value={filters.trangThaiDoiSoat} onChange={setFilter('trangThaiDoiSoat')} options={RECONCILE} />
          <Input label="Tìm mã" value={filters.q} onChange={setFilter('q')} placeholder="TXN-…, HD…, DP…" />
        </div>
      </Card>

      <div className="grid cols-3">
        <StatCard label="Tổng thu" value={formatMoney(t.tongThu)} compare="thu cọc + thanh toán" />
        <StatCard label="Tổng hoàn" value={formatMoney(t.tongHoan)} />
        <StatCard label="Giao dịch sai lệch" value={t.soSaiLech} unit="giao dịch" tone={t.soSaiLech ? 'danger' : 'default'} />
      </div>

      <Card>
        {canReconcile && selected.length > 0 && (
          <div className="alert alert-info row-between" style={{ marginBottom: 12 }}>
            <span>Đã chọn {selected.length} giao dịch</span>
            <span className="row" style={{ gap: 8 }}>
              <Button size="sm" onClick={() => mark(selected, 'DA_KHOP')}>Đánh dấu khớp</Button>
              <Button size="sm" variant="secondary" onClick={() => { setNoteFor(selected); setNote(''); setNoteError(''); }}>Đánh dấu sai lệch</Button>
            </span>
          </div>
        )}
        <Table columns={columns.filter(Boolean)} data={data.rows} rowKey="MaGD" loading={loading} emptyText="Không có giao dịch trong khoảng lọc" />
        <div style={{ marginTop: 16 }}>
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
        </div>
      </Card>

      <Modal
        open={Boolean(noteFor)}
        title={`Ghi nhận sai lệch (${noteFor?.length || 0} giao dịch)`}
        width={480}
        onClose={() => setNoteFor(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setNoteFor(null)}>Hủy</Button>
            <Button variant="danger" onClick={submitNote}>Lưu sai lệch</Button>
          </>
        }
      >
        <Input label="Ghi chú" required multiline rows={3} value={note} onChange={(e) => { setNote(e.target.value); setNoteError(''); }} error={noteError} placeholder="Sao kê ngân hàng thiếu 50.000 đ…" />
      </Modal>
    </div>
  );
}

function RefundsTab() {
  const { can } = useAuth();
  // Thực hiện hoàn tiền cần quyền thêm giao dịch (lễ tân)
  const canRefund = can(CN.GIAO_DICH, ACTION.THEM);
  const [status, setStatus] = useState('CHO_XU_LY');
  const [rows, setRows] = useState(null);
  const [doing, setDoing] = useState(null);
  const [maPT, setMaPT] = useState('CHUYEN_KHOAN');
  const [ghiChu, setGhiChu] = useState('');

  const load = useCallback(() => {
    setRows(null);
    transactionApi
      .refunds(status)
      .then(({ data }) => setRows(data.data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setRows([]);
      });
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit() {
    try {
      const { data } = await transactionApi.refund({ maYC: doing.MaYC, maPT, ghiChu });
      toast.success(`Đã hoàn ${formatMoney(doing.SoTien)} – mã giao dịch ${data.data.giaoDich.MaGD}`);
      setDoing(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <Card>
      <div className="row" style={{ marginBottom: 12 }}>
        <button type="button" className={`chip ${status === 'CHO_XU_LY' ? 'active' : ''}`} onClick={() => setStatus('CHO_XU_LY')}>Chờ hoàn</button>
        <button type="button" className={`chip ${status === 'DA_XU_LY' ? 'active' : ''}`} onClick={() => setStatus('DA_XU_LY')}>Đã hoàn</button>
      </div>
      <Table
        rowKey="MaYC"
        data={rows || []}
        loading={!rows}
        emptyText="Không có khoản hoàn tiền"
        columns={[
          { key: 'MaYC', title: 'Mã YC', render: (r) => `YC${r.MaYC}` },
          { key: 'MaThamChieu', title: 'Đơn' },
          { key: 'khach', title: 'Khách', render: (r) => `${r.khach || ''} ${r.soDienThoai ? `· ${r.soDienThoai}` : ''}` },
          { key: 'LyDo', title: 'Lý do' },
          { key: 'SoTien', title: 'Số tiền', align: 'right', render: (r) => formatMoney(r.SoTien) },
          { key: 'ThoiGianDuyet', title: 'Duyệt lúc', render: (r) => formatDateTime(r.ThoiGianDuyet) },
          {
            key: 'act',
            title: '',
            render: (r) =>
              r.TrangThaiXuLy === 'CHO_XU_LY' ? (
                canRefund ? <Button size="sm" onClick={() => { setDoing(r); setGhiChu(''); }}>Hoàn tiền</Button> : <span className="muted">Chờ lễ tân hoàn</span>
              ) : (
                <span className="muted">{r.DuLieu?.maGD}</span>
              ),
          },
        ]}
      />
      <Modal
        open={Boolean(doing)}
        title={`Hoàn tiền đơn ${doing?.MaThamChieu || ''}`}
        width={460}
        onClose={() => setDoing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDoing(null)}>Hủy</Button>
            <Button onClick={submit}>Xác nhận đã hoàn {doing ? formatMoney(doing.SoTien) : ''}</Button>
          </>
        }
      >
        <div className="grid">
          <Select label="Cách hoàn" value={maPT} onChange={(e) => setMaPT(e.target.value)} options={METHODS.slice(1)} />
          <Input label="Ghi chú" value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} placeholder="Số tham chiếu chuyển khoản…" />
        </div>
      </Modal>
    </Card>
  );
}

export default function MH23TransactionPage() {
  const [tab, setTab] = useState('tx');
  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Tài chính &amp; báo cáo</span>
          <span>Giao dịch &amp; đối soát</span>
        </div>
        <h1 className="pg-title">Giao dịch và đối soát</h1>
      </div>
      <div className="tabs">
        <button type="button" className={`tab ${tab === 'tx' ? 'active' : ''}`} onClick={() => setTab('tx')}>Giao dịch</button>
        <button type="button" className={`tab ${tab === 'refund' ? 'active' : ''}`} onClick={() => setTab('refund')}>Hoàn tiền</button>
      </div>
      {tab === 'tx' ? <TransactionsTab /> : <RefundsTab />}
    </div>
  );
}
