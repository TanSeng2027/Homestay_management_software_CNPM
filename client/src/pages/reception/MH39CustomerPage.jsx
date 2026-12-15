// MH39 – Khách hàng và lịch sử lưu trú. ?ma=KH000001 mở trang chi tiết.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import customerApi from '../../services/customerApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import { PATHS } from '../../constants/paths';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const PAGE_SIZE = 10;
const TAGS = { KHACH_QUEN: 'Khách quen', KHACH_MOI: 'Khách mới' };

const maskId = (cccd) => (cccd ? `${cccd.slice(0, 4)}${'x'.repeat(Math.max(0, cccd.length - 7))}${cccd.slice(-3)}` : '—');

function Avatar({ name }) {
  const letter = (name || '?').trim().split(/\s+/).pop().charAt(0).toUpperCase();
  return (
    <span style={{ display: 'inline-flex', width: 32, height: 32, borderRadius: '50%', background: '#F0FDFA', color: '#0F766E', alignItems: 'center', justifyContent: 'center', fontWeight: 600, marginRight: 8 }}>
      {letter}
    </span>
  );
}

function EditCustomerModal({ customer, onClose, onSaved }) {
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (customer) {
      setForm({
        hoTen: customer.HoTen,
        soDienThoai: customer.SoDienThoai,
        email: customer.Email || '',
        cccd: customer.CCCD || '',
        quocTich: customer.QuocTich || '',
        ghiChu: customer.GhiChu || '',
      });
    }
  }, [customer]);

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  async function save() {
    setSaving(true);
    try {
      await customerApi.update(customer.MaKH, form);
      toast.success('Đã cập nhật thông tin khách');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={Boolean(customer)}
      title={`Sửa thông tin ${customer?.MaKH || ''}`}
      width={560}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={save} disabled={saving}>Lưu</Button>
        </>
      }
    >
      <div className="grid cols-2">
        <Input label="Họ tên" required value={form.hoTen || ''} onChange={set('hoTen')} />
        <Input label="Số điện thoại" required value={form.soDienThoai || ''} onChange={set('soDienThoai')} />
        <Input label="Email" value={form.email || ''} onChange={set('email')} />
        <Input label="CCCD/hộ chiếu" value={form.cccd || ''} onChange={set('cccd')} />
        <Input label="Quốc tịch" value={form.quocTich || ''} onChange={set('quocTich')} />
        <Input label="Ghi chú" value={form.ghiChu || ''} onChange={set('ghiChu')} placeholder="thích phòng tầng 1" />
      </div>
    </Modal>
  );
}

function CustomerDetail({ maKH, onBack }) {
  const navigate = useNavigate();
  const { can } = useAuth();
  const [customer, setCustomer] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    customerApi
      .get(maKH)
      .then(({ data }) => setCustomer(data.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [maKH]);

  useEffect(() => {
    load();
  }, [load]);

  if (!customer) return <Skeleton rows={10} />;

  const reviews = customer.danhGias || [];
  const avgStars = reviews.length ? (reviews.reduce((s, r) => s + Number(r.SoSao || r.MucHaiLong || 0), 0) / reviews.length).toFixed(1) : null;

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Đặt phòng &amp; thanh toán</span>
          <span><a href="#" onClick={(e) => { e.preventDefault(); onBack(); }}>Khách hàng</a></span>
          <span>{customer.MaKH}</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">{customer.HoTen}</h1>
          <div className="pg-actions">
            {can(CN.KHACH_HANG, ACTION.SUA) && (
              <Button variant="secondary" onClick={() => setEditing(customer)}>Sửa thông tin</Button>
            )}
            {can(CN.DAT_PHONG_TRUC_TUYEN, ACTION.THEM) && (
              <Button onClick={() => navigate(`${PATHS.WALK_IN_BOOKING}?maKH=${customer.MaKH}`)}>Đặt phòng cho khách này</Button>
            )}
          </div>
        </div>
      </div>

      <div className="split-4-8">
        <Card title="Hồ sơ">
          <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
            <dt>Mã KH</dt>
            <dd>{customer.MaKH}</dd>
            <dt>SĐT</dt>
            <dd>{customer.SoDienThoai}</dd>
            <dt>Email</dt>
            <dd>{customer.Email || '—'}</dd>
            <dt>CCCD</dt>
            <dd>{maskId(customer.CCCD)}</dd>
            <dt>Quốc tịch</dt>
            <dd>{customer.QuocTich || '—'}</dd>
            <dt>Ngày tạo</dt>
            <dd>{formatDate(String(customer.NgayTao).slice(0, 10))}</dd>
            <dt>Ghi chú</dt>
            <dd>{customer.GhiChu || '—'}</dd>
            <dt>Nhãn</dt>
            <dd><span className="chip active" style={{ cursor: 'default' }}>{TAGS[customer.nhan]}</span></dd>
          </dl>
        </Card>

        <div className="grid">
          <div className="grid cols-3">
            <StatCard label="Số đêm đã ở" value={customer.soDem} unit="đêm" compare={`${customer.soLanLuuTru} lần lưu trú`} />
            <StatCard label="Tổng chi tiêu" value={formatMoney(customer.tongChiTieu)} compare="theo hóa đơn đã thanh toán" />
            <StatCard label="Điểm đánh giá đã gửi" value={avgStars ? `${avgStars} ★` : '—'} compare={`${reviews.length} đánh giá`} />
          </div>
          <Card title="Lịch sử đơn">
            <Table
              rowKey="MaDP"
              data={customer.datPhongs}
              emptyText="Khách chưa có đơn nào"
              columns={[
                { key: 'MaDP', title: 'Mã đơn' },
                { key: 'phong', title: 'Phòng', render: (b) => b.phong?.SoPhong },
                { key: 'ngay', title: 'Ngày', render: (b) => `${formatDate(b.NgayNhan)} – ${formatDate(b.NgayTraThucTe || b.NgayTra)}` },
                { key: 'TongTienPhong', title: 'Tiền phòng', align: 'right', render: (b) => formatMoney(b.TongTienPhong) },
                { key: 'MaTT', title: 'Trạng thái', render: (b) => <StatusBadge type="booking" status={b.MaTT} /> },
              ]}
            />
          </Card>
          <Card title="Đánh giá đã viết">
            {reviews.length === 0 ? (
              <p className="muted">Khách chưa gửi đánh giá.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.MaDG || r.MaDP} style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <strong>{r.MaDP}</strong> · {r.SoSao || r.MucHaiLong} ★
                  <div>{r.YKien || r.NoiDung}</div>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>

      <EditCustomerModal
        customer={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          load();
        }}
      />
    </div>
  );
}

export default function MH39CustomerPage() {
  const [params, setParams] = useSearchParams();
  const maKH = params.get('ma');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (maKH) return undefined;
    setLoading(true);
    const timer = setTimeout(() => {
      customerApi
        .list({ q, page, pageSize: PAGE_SIZE })
        .then(({ data: res }) => setData({ rows: res.data, total: res.meta.total }))
        .catch((err) => toast.error(getErrorMessage(err)))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [q, page, maKH]);

  if (maKH) return <CustomerDetail maKH={maKH} onBack={() => setParams({})} />;

  const columns = [
    { key: 'MaKH', title: 'Mã KH' },
    { key: 'HoTen', title: 'Họ tên', render: (c) => <span className="row" style={{ gap: 0 }}><Avatar name={c.HoTen} />{c.HoTen}</span> },
    { key: 'SoDienThoai', title: 'SĐT' },
    { key: 'Email', title: 'Email', render: (c) => c.Email || '—' },
    { key: 'soLanLuuTru', title: 'Số lần lưu trú', align: 'center' },
    { key: 'tongChiTieu', title: 'Tổng chi tiêu', align: 'right', render: (c) => formatMoney(c.tongChiTieu) },
    { key: 'lanGanNhat', title: 'Lần gần nhất', render: (c) => (c.lanGanNhat ? formatDate(c.lanGanNhat) : '—') },
    { key: 'nhan', title: 'Thẻ', render: (c) => <span className={`chip ${c.nhan === 'KHACH_QUEN' ? 'active' : ''}`} style={{ cursor: 'default', padding: '2px 10px' }}>{TAGS[c.nhan]}</span> },
  ];

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Đặt phòng &amp; thanh toán</span>
          <span>Khách hàng</span>
        </div>
        <h1 className="pg-title">Khách hàng</h1>
      </div>
      <Card>
        <div className="row" style={{ marginBottom: 16 }}>
          <Input
            placeholder="Tìm theo mã, tên, SĐT, email"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Table columns={columns} data={data.rows} rowKey="MaKH" loading={loading} onRowClick={(c) => setParams({ ma: c.MaKH })} emptyText="Không tìm thấy khách hàng" />
        <div style={{ marginTop: 16 }}>
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
        </div>
      </Card>
    </div>
  );
}
