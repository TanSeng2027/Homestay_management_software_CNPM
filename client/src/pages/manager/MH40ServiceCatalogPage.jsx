// MH40 – Danh mục dịch vụ và bảng giá (UC17)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import Card from '../../components/Card';
import { toast } from '../../components/Toast';
import serviceApi from '../../services/serviceApi';
import formatMoney from '../../utils/formatMoney';
import getErrorMessage from '../../utils/getErrorMessage';
import fileUrl from '../../utils/fileUrl';
import { REVENUE_CATEGORIES, SERVICE_GROUPS, labelOf, serviceCode } from '../../constants/services';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const EMPTY = { tenDV: '', nhomDV: 'AN_UONG', donViTinh: '', donGia: '', maHangMuc: 'AN_UONG', moTa: '' };

function ServiceDrawer({ open, service, defaultGroup, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFile(null);
    setForm(
      service
        ? {
            tenDV: service.TenDV,
            nhomDV: service.NhomDV,
            donViTinh: service.DonViTinh,
            donGia: String(service.DonGia),
            maHangMuc: service.MaHangMuc,
            moTa: service.MoTa || '',
          }
        : { ...EMPTY, nhomDV: defaultGroup },
    );
  }, [open, service, defaultGroup]);

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  async function handleSave() {
    const errs = {};
    if (!form.tenDV.trim()) errs.tenDV = 'Nhập tên dịch vụ';
    if (!form.donViTinh.trim()) errs.donViTinh = 'Nhập đơn vị tính';
    if (!(Number(form.donGia) > 0)) errs.donGia = 'Đơn giá phải lớn hơn 0';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = { ...form, tenDV: form.tenDV.trim(), donViTinh: form.donViTinh.trim(), donGia: Number(form.donGia) };
    setSaving(true);
    try {
      const { data } = service ? await serviceApi.update(service.MaDV, body) : await serviceApi.create(body);
      if (file) await serviceApi.uploadImage(data.data.MaDV, file);
      toast.success(service ? 'Đã cập nhật dịch vụ' : 'Đã thêm dịch vụ');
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
      title={service ? `Sửa dịch vụ – ${service.TenDV}` : 'Thêm dịch vụ'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={handleSave} disabled={saving}>Lưu</Button>
        </>
      }
    >
      <div className="grid">
        <Input label="Tên dịch vụ" required value={form.tenDV} onChange={set('tenDV')} error={errors.tenDV} />
        <Select label="Nhóm" required value={form.nhomDV} onChange={set('nhomDV')} options={SERVICE_GROUPS} />
        <div className="grid cols-2">
          <Input label="Đơn vị tính" required value={form.donViTinh} onChange={set('donViTinh')} error={errors.donViTinh} placeholder="suất, ngày, lần" />
          <Input label="Đơn giá (đồng)" required type="number" min={1} value={form.donGia} onChange={set('donGia')} error={errors.donGia} />
        </div>
        <Select label="Hạng mục doanh thu" required value={form.maHangMuc} onChange={set('maHangMuc')} options={REVENUE_CATEGORIES} />
        <Input label="Mô tả" multiline rows={3} value={form.moTa} onChange={set('moTa')} />
        <label className="muted">
          Ảnh
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} style={{ display: 'block', marginTop: 6 }} />
        </label>
        {service && <p className="muted">Đổi giá không ảnh hưởng dịch vụ đã ghi nhận trước đó.</p>}
      </div>
    </Modal>
  );
}

export default function MH40ServiceCatalogPage() {
  const { can } = useAuth();
  // Nhân viên chỉ xem bảng giá
  const canCreate = can(CN.DICH_VU, ACTION.THEM);
  const canEdit = can(CN.DICH_VU, ACTION.SUA);
  const [group, setGroup] = useState('AN_UONG');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState({ open: false, service: null });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await serviceApi.list({ nhomDV: group });
      setServices(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [group]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggle(service) {
    try {
      await serviceApi.update(service.MaDV, { dangCungCap: !service.DangCungCap });
      setServices((list) => list.map((s) => (s.MaDV === service.MaDV ? { ...s, DangCungCap: !s.DangCungCap } : s)));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const columns = [
    {
      key: 'HinhAnh',
      title: 'Ảnh',
      render: (s) =>
        s.HinhAnh ? <img src={fileUrl(s.HinhAnh)} alt="" style={{ width: 48, height: 36, objectFit: 'cover', borderRadius: 4 }} /> : <span className="muted">—</span>,
    },
    { key: 'MaDV', title: 'Mã DV', render: (s) => serviceCode(s.MaDV) },
    { key: 'TenDV', title: 'Tên dịch vụ', render: (s) => <strong>{s.TenDV}</strong> },
    { key: 'DonViTinh', title: 'Đơn vị tính' },
    { key: 'DonGia', title: 'Đơn giá', align: 'right', render: (s) => formatMoney(s.DonGia) },
    { key: 'MaHangMuc', title: 'Hạng mục doanh thu', render: (s) => labelOf(REVENUE_CATEGORIES, s.MaHangMuc) },
    { key: 'soLanDungThangNay', title: 'Số lần dùng tháng này', align: 'right' },
    {
      key: 'DangCungCap',
      title: 'Trạng thái',
      render: (s) => (
        <label className="check">
          <input type="checkbox" checked={s.DangCungCap} onChange={() => toggle(s)} disabled={!canEdit} />
          {s.DangCungCap ? 'Đang cung cấp' : 'Ngừng'}
        </label>
      ),
    },
    canEdit && {
      key: 'actions',
      title: 'Thao tác',
      render: (s) => (
        <Button size="sm" variant="ghost" onClick={() => setDrawer({ open: true, service: s })}>Sửa</Button>
      ),
    },
  ];

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Homestay, phòng &amp; nhân sự</span>
          <span>Dịch vụ</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Danh mục dịch vụ và bảng giá</h1>
          {canCreate && <Button onClick={() => setDrawer({ open: true, service: null })}>+ Thêm dịch vụ</Button>}
        </div>
      </div>

      <div className="tabs">
        {SERVICE_GROUPS.map((g) => (
          <button key={g.value} type="button" className={`tab ${group === g.value ? 'active' : ''}`} onClick={() => setGroup(g.value)}>
            {g.label}
          </button>
        ))}
      </div>

      <Card>
        <Table columns={columns.filter(Boolean)} data={services} rowKey="MaDV" loading={loading} emptyText="Nhóm này chưa có dịch vụ" />
      </Card>

      <ServiceDrawer
        open={drawer.open}
        service={drawer.service}
        defaultGroup={group}
        onClose={() => setDrawer({ open: false, service: null })}
        onSaved={() => {
          setDrawer({ open: false, service: null });
          load();
        }}
      />
    </div>
  );
}
