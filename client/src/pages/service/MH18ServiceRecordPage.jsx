// MH18 – Ghi nhận dịch vụ (Nhân viên, lễ tân, UC17). ?hoSo=HS000001 để chọn sẵn phòng
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import { toast } from '../../components/Toast';
import stayApi from '../../services/stayApi';
import serviceApi from '../../services/serviceApi';
import formatMoney from '../../utils/formatMoney';
import { formatTime } from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import fileUrl from '../../utils/fileUrl';
import { SERVICE_GROUPS } from '../../constants/services';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const GROUP_TABS = SERVICE_GROUPS; // gồm cả Tour & trải nghiệm (VD Tour săn mây) để lễ tân, nhân viên ghi cho khách
const nowHHmm = () => formatTime(new Date());

function NewRecordTab({ initialStay }) {
  const [stays, setStays] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(initialStay || '');
  const [group, setGroup] = useState('AN_UONG');
  const [catalog, setCatalog] = useState([]);
  const [lines, setLines] = useState([]);
  const [ghiChu, setGhiChu] = useState('');
  const [gio, setGio] = useState(nowHHmm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadStays = useCallback(() => {
    stayApi
      .active()
      .then(({ data }) => setStays(data.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    loadStays();
  }, [loadStays]);

  useEffect(() => {
    serviceApi
      .list({ nhomDV: group, dangCungCap: true })
      .then(({ data }) => setCatalog(data.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [group]);

  const filteredStays = stays.filter(
    (s) => !search || s.phong.toLowerCase().includes(search.toLowerCase()) || (s.khach || '').toLowerCase().includes(search.toLowerCase()),
  );
  const stay = stays.find((s) => s.maHoSo === selected);
  const total = lines.reduce((s, l) => s + l.donGia * l.soLuong, 0);

  function addService(svc) {
    setLines((ls) => {
      const found = ls.find((l) => l.maDV === svc.MaDV);
      if (found) return ls.map((l) => (l.maDV === svc.MaDV ? { ...l, soLuong: l.soLuong + 1 } : l));
      return [...ls, { maDV: svc.MaDV, ten: svc.TenDV, donVi: svc.DonViTinh, donGia: svc.DonGia, soLuong: 1 }];
    });
  }

  const changeQty = (maDV, delta) =>
    setLines((ls) => ls.map((l) => (l.maDV === maDV ? { ...l, soLuong: l.soLuong + delta } : l)).filter((l) => l.soLuong > 0));

  async function save() {
    setError('');
    if (!stay) {
      setError('Chọn phòng đang có khách');
      return;
    }
    setSaving(true);
    try {
      const [h, m] = gio.split(':').map(Number);
      const thoiGian = new Date();
      thoiGian.setHours(h, m, 0, 0);
      await stayApi.recordServices(stay.maHoSo, {
        items: lines.map((l, i) => ({ maDV: l.maDV, soLuong: l.soLuong, ghiChu: i === 0 ? ghiChu : '' })),
        thoiGian: thoiGian.toISOString(),
      });
      toast.success(`Đã ghi ${lines.length} dịch vụ cho ${stay.phong}`);
      setLines([]);
      setGhiChu('');
      setGio(nowHHmm());
    } catch (err) {
      setError(getErrorMessage(err));
      loadStays();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 3fr) minmax(0, 6fr) minmax(240px, 3fr)', gap: 24, alignItems: 'start' }}>
      <Card title="Chọn phòng">
        <Input placeholder="Tìm phòng hoặc tên khách" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="grid" style={{ marginTop: 12, gap: 8 }}>
          {filteredStays.length === 0 && <p className="muted">Không có phòng đang có khách.</p>}
          {filteredStays.map((s) => (
            <button key={s.maHoSo} type="button" className={`list-item ${selected === s.maHoSo ? 'active' : ''}`} onClick={() => setSelected(s.maHoSo)} style={{ textAlign: 'left' }}>
              <strong>{s.phong}</strong> – {s.khach}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Danh mục dịch vụ">
        <div className="tabs" style={{ marginBottom: 16 }}>
          {GROUP_TABS.map((g) => (
            <button key={g.value} type="button" className={`tab ${group === g.value ? 'active' : ''}`} onClick={() => setGroup(g.value)}>
              {g.label}
            </button>
          ))}
        </div>
        {catalog.length === 0 ? (
          <EmptyState title="Nhóm này chưa có dịch vụ" />
        ) : (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))' /* thẻ tối thiểu 150px, giá không chạm mép */ }}>
            {catalog.map((svc) => (
              <button key={svc.MaDV} type="button" className="list-item" onClick={() => addService(svc)} style={{ textAlign: 'left' }}>
                {svc.HinhAnh ? (
                  <img src={fileUrl(svc.HinhAnh)} alt="" style={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 6 }} />
                ) : (
                  <div style={{ height: 80, borderRadius: 6, background: '#F0FDFA' }} />
                )}
                <div style={{ marginTop: 8, fontWeight: 600 }}>{svc.TenDV}</div>
                <div className="money">
                  {formatMoney(svc.DonGia)}/{svc.DonViTinh}
                </div>
              </button>
            ))}
          </div>
        )}
      </Card>

      <Card title={`Phiếu dịch vụ${stay ? ` – ${stay.phong}` : ''}`}>
        {lines.length === 0 ? (
          <p className="muted">Bấm vào dịch vụ để thêm vào phiếu.</p>
        ) : (
          lines.map((l) => (
            <div key={l.maDV} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
              <div>
                <div>{l.ten}</div>
                <div className="muted">{formatMoney(l.donGia)} × {l.soLuong} = {formatMoney(l.donGia * l.soLuong)}</div>
              </div>
              <div className="row" style={{ gap: 4 }}>
                <Button size="sm" variant="secondary" onClick={() => changeQty(l.maDV, -1)}>−</Button>
                <span style={{ minWidth: 20, textAlign: 'center' }}>{l.soLuong}</span>
                <Button size="sm" variant="secondary" onClick={() => changeQty(l.maDV, 1)}>+</Button>
              </div>
            </div>
          ))
        )}
        <div className="grid" style={{ marginTop: 12 }}>
          <Input label="Ghi chú" value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} placeholder="ít đường" />
          <Input label="Thời gian" value={gio} onChange={(e) => setGio(e.target.value)} placeholder="07:45" />
          <div className="row-between">
            <span>Tạm tính</span>
            <strong className="money">{formatMoney(total)}</strong>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <Button size="lg" disabled={!lines.length || !stay || saving} onClick={save}>Lưu dịch vụ</Button>
        </div>
      </Card>
    </div>
  );
}

function RecordedTab() {
  const { can } = useAuth();
  // Nhân viên được sửa số lượng nhưng không được hủy dòng (cần quyền xóa)
  const canEdit = can(CN.GHI_NHAN_DICH_VU, ACTION.SUA);
  const canCancel = can(CN.GHI_NHAN_DICH_VU, ACTION.XOA);
  const [data, setData] = useState({ dong: [], tongCa: 0 });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [qty, setQty] = useState('');
  const [cancelling, setCancelling] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    stayApi
      .usages()
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveEdit() {
    try {
      await stayApi.updateUsage(editing.MaSD, { soLuong: Number(qty) });
      toast.success('Đã sửa dòng dịch vụ');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function confirmCancel() {
    try {
      await stayApi.cancelUsage(cancelling.MaSD);
      toast.success('Đã hủy dòng dịch vụ');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(null);
    }
  }

  const rows = useMemo(() => data.dong, [data]);
  const columns = [
    { key: 'gio', title: 'Giờ', render: (r) => formatTime(r.ThoiGian) },
    { key: 'phong', title: 'Phòng', render: (r) => r.hoSo?.phong?.SoPhong },
    { key: 'khach', title: 'Khách', render: (r) => r.hoSo?.khachHang?.HoTen },
    { key: 'dv', title: 'Dịch vụ', render: (r) => <span style={{ textDecoration: r.DaHuy ? 'line-through' : 'none' }}>{r.dichVu?.TenDV}</span> },
    { key: 'SoLuong', title: 'SL', align: 'center' },
    { key: 'DonGia', title: 'Đơn giá', align: 'right', render: (r) => formatMoney(r.DonGia) },
    { key: 'ThanhTien', title: 'Thành tiền', align: 'right', render: (r) => formatMoney(r.ThanhTien) },
    { key: 'NguoiGhi', title: 'Người ghi', render: (r) => r.NguoiGhi },
    {
      key: 'actions',
      title: '',
      render: (r) =>
        r.DaHuy ? (
          <span className="muted">Đã hủy</span>
        ) : (
          <div className="row" style={{ gap: 4 }}>
            {canEdit && <Button size="sm" variant="ghost" onClick={() => { setEditing(r); setQty(String(r.SoLuong)); }}>Sửa</Button>}
            {canCancel && <Button size="sm" variant="ghost" onClick={() => setCancelling(r)}>Hủy dòng</Button>}
          </div>
        ),
    },
  ];

  return (
    <Card>
      <Table columns={columns} data={rows} rowKey="MaSD" loading={loading} emptyText="Chưa ghi dịch vụ nào trong ca" />
      <div className="row-between" style={{ marginTop: 16, fontSize: 16 }}>
        <span>Tổng ca</span>
        <strong className="money">{formatMoney(data.tongCa)}</strong>
      </div>
      <Modal
        open={Boolean(editing)}
        title="Sửa số lượng"
        width={400}
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Hủy</Button>
            <Button onClick={saveEdit}>Lưu</Button>
          </>
        }
      >
        <Input label={editing?.dichVu?.TenDV} type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} />
      </Modal>
      <ConfirmDialog
        open={Boolean(cancelling)}
        danger
        title="Hủy dòng dịch vụ?"
        message={cancelling ? `${cancelling.dichVu?.TenDV} × ${cancelling.SoLuong} của phòng ${cancelling.hoSo?.phong?.SoPhong} sẽ không tính vào hóa đơn.` : ''}
        confirmText="Hủy dòng"
        cancelText="Giữ lại"
        onConfirm={confirmCancel}
        onCancel={() => setCancelling(null)}
      />
    </Card>
  );
}

export default function MH18ServiceRecordPage() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState('new');
  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Ghi nhận dịch vụ</span>
        </div>
        <h1 className="pg-title">Ghi nhận dịch vụ</h1>
      </div>
      <div className="tabs">
        <button type="button" className={`tab ${tab === 'new' ? 'active' : ''}`} onClick={() => setTab('new')}>Ghi nhận mới</button>
        <button type="button" className={`tab ${tab === 'done' ? 'active' : ''}`} onClick={() => setTab('done')}>Đã ghi trong ca</button>
      </div>
      {tab === 'new' ? <NewRecordTab initialStay={params.get('hoSo')} /> : <RecordedTab />}
    </div>
  );
}
