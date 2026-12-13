// MH41 – Loại phòng (UC12)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Card from '../../components/Card';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import Skeleton from '../../components/Skeleton';
import { toast } from '../../components/Toast';
import roomApi from '../../services/roomApi';
import homestayApi from '../../services/homestayApi';
import formatMoney from '../../utils/formatMoney';
import getErrorMessage from '../../utils/getErrorMessage';
import fileUrl from '../../utils/fileUrl';
import { AMENITIES, amenityLabel } from '../../constants/amenities';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const EMPTY = { tenLoaiPhong: '', sucChua: '', giaCoBan: '', dienTich: '', loaiGiuong: '', tienNghi: [], hinhAnh: '', moTa: '' };

function validate(f) {
  const e = {};
  if (!f.tenLoaiPhong.trim()) e.tenLoaiPhong = 'Nhập tên loại phòng';
  if (!(Number(f.sucChua) > 0)) e.sucChua = 'Sức chứa phải lớn hơn 0';
  if (!(Number(f.giaCoBan) > 0)) e.giaCoBan = 'Giá cơ bản phải lớn hơn 0';
  if (f.dienTich !== '' && !(Number(f.dienTich) >= 0)) e.dienTich = 'Diện tích không hợp lệ';
  return e;
}

function RoomTypeModal({ open, type, maHomestay, onClose, onSaved, onDelete }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      type
        ? {
            tenLoaiPhong: type.TenLoaiPhong,
            sucChua: String(type.SucChua),
            giaCoBan: String(type.GiaCoBan),
            dienTich: type.DienTich == null ? '' : String(type.DienTich),
            loaiGiuong: type.LoaiGiuong || '',
            tienNghi: type.TienNghi || [],
            hinhAnh: type.HinhAnh || '',
            moTa: type.MoTa || '',
          }
        : EMPTY,
    );
  }, [open, type]);

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));
  const toggle = (value) =>
    setForm((f) => ({ ...f, tienNghi: f.tienNghi.includes(value) ? f.tienNghi.filter((v) => v !== value) : [...f.tienNghi, value] }));

  async function handleSave() {
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = {
      tenLoaiPhong: form.tenLoaiPhong.trim(),
      sucChua: Number(form.sucChua),
      giaCoBan: Number(form.giaCoBan),
      dienTich: form.dienTich === '' ? null : Number(form.dienTich),
      loaiGiuong: form.loaiGiuong,
      tienNghi: form.tienNghi,
      hinhAnh: form.hinhAnh,
      moTa: form.moTa,
    };
    setSaving(true);
    try {
      if (type) await roomApi.updateType(type.MaLoaiPhong, body);
      else await roomApi.createType({ ...body, maHomestay });
      toast.success('Đã lưu loại phòng');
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
      width={640}
      title={type ? `Sửa loại phòng – ${type.TenLoaiPhong}` : 'Thêm loại phòng'}
      onClose={onClose}
      footer={
        <>
          {type && <Button variant="danger" onClick={() => onDelete(type)}>Xóa</Button>}
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={handleSave} disabled={saving}>Lưu</Button>
        </>
      }
    >
      <div className="grid cols-2">
        <div className="span-2">
          <Input label="Tên loại phòng" required value={form.tenLoaiPhong} onChange={set('tenLoaiPhong')} error={errors.tenLoaiPhong} />
        </div>
        <Input label="Sức chứa tối đa" required type="number" min={1} value={form.sucChua} onChange={set('sucChua')} error={errors.sucChua} />
        <Input label="Giá cơ bản (đồng/đêm)" required type="number" min={1} value={form.giaCoBan} onChange={set('giaCoBan')} error={errors.giaCoBan} />
        <Input label="Diện tích (m²)" type="number" min={0} value={form.dienTich} onChange={set('dienTich')} error={errors.dienTich} />
        <Input label="Loại giường" value={form.loaiGiuong} onChange={set('loaiGiuong')} placeholder="1 giường đôi 1m6" />
        <div className="span-2">
          <div className="muted" style={{ marginBottom: 8 }}>Tiện nghi</div>
          <div className="row">
            {AMENITIES.map((a) => (
              <button key={a.value} type="button" className={`chip ${form.tienNghi.includes(a.value) ? 'active' : ''}`} onClick={() => toggle(a.value)}>
                {a.label}
              </button>
            ))}
          </div>
        </div>
        <div className="span-2">
          <Input label="Đường dẫn ảnh" value={form.hinhAnh} onChange={set('hinhAnh')} placeholder="/uploads/homestays/..." />
        </div>
        <div className="span-2">
          <Input label="Mô tả" multiline rows={3} value={form.moTa} onChange={set('moTa')} />
        </div>
      </div>
    </Modal>
  );
}

export default function MH41RoomTypePage() {
  const [types, setTypes] = useState(null);
  const [maHomestay, setMaHomestay] = useState(null);
  const [modal, setModal] = useState({ open: false, type: null });
  const [deleting, setDeleting] = useState(null);
  const { can } = useAuth();
  // Lễ tân, buồng phòng chỉ có quyền xem loại phòng (CN06) và không có quyền đọc thông tin homestay (CN05).
  const canCreate = can(CN.PHONG, ACTION.THEM);
  const canEdit = can(CN.PHONG, ACTION.SUA);

  const load = useCallback(async () => {
    try {
      const [typeRes, homestayRes] = await Promise.all([
        roomApi.listTypes(),
        canCreate ? homestayApi.listMine() : Promise.resolve(null),
      ]);
      setTypes(typeRes.data.data);
      setMaHomestay(homestayRes?.data.data[0]?.MaHomestay ?? null);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setTypes([]);
    }
  }, [canCreate]);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmDelete() {
    try {
      await roomApi.deleteType(deleting.MaLoaiPhong);
      toast.success(`Đã xóa loại phòng ${deleting.TenLoaiPhong}`);
      setModal({ open: false, type: null });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Homestay, phòng &amp; nhân sự</span>
          <span>Loại phòng</span>
        </div>
        <h1 className="pg-title">Loại phòng</h1>
      </div>

      {!types ? (
        <Skeleton rows={6} />
      ) : (
        <div className="grid cols-3">
          {types.map((t) => (
            <Card key={t.MaLoaiPhong}>
              {t.HinhAnh && (
                <img src={fileUrl(t.HinhAnh)} alt={t.TenLoaiPhong} style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 8, marginBottom: 12 }} />
              )}
              <div className="row-between">
                <h3 style={{ margin: 0, fontSize: 18 }}>{t.TenLoaiPhong}</h3>
                <span className="money">{formatMoney(t.GiaCoBan)}/đêm</span>
              </div>
              <p className="muted" style={{ margin: '8px 0' }}>
                Tối đa {t.SucChua} khách{t.DienTich ? ` · ${t.DienTich} m²` : ''}{t.LoaiGiuong ? ` · ${t.LoaiGiuong}` : ''}
              </p>
              <p style={{ margin: '8px 0', fontSize: 14 }}>
                {t.soPhong} phòng – {t.soPhongSanSang} Sẵn sàng
              </p>
              <div className="row" style={{ gap: 6, marginBottom: 12 }}>
                {(t.TienNghi || []).map((a) => (
                  <span key={a} className="chip" style={{ cursor: 'default', padding: '2px 10px', fontSize: 12 }}>{amenityLabel(a)}</span>
                ))}
              </div>
              {canEdit && <Button variant="secondary" onClick={() => setModal({ open: true, type: t })}>Sửa</Button>}
            </Card>
          ))}
          {canCreate && (
          <button
            type="button"
            onClick={() => setModal({ open: true, type: null })}
            disabled={!maHomestay}
            style={{ minHeight: 220, border: '2px dashed #CBD5E1', borderRadius: 8, background: 'transparent', cursor: 'pointer', fontSize: 16, color: '#0F766E' }}
          >
            + Thêm loại phòng
            {!maHomestay && <div className="muted">Tạo thông tin homestay trước (MH11)</div>}
          </button>
          )}
        </div>
      )}

      <RoomTypeModal
        open={modal.open}
        type={modal.type}
        maHomestay={maHomestay}
        onClose={() => setModal({ open: false, type: null })}
        onSaved={() => {
          setModal({ open: false, type: null });
          load();
        }}
        onDelete={setDeleting}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        title="Xóa loại phòng?"
        message={deleting ? `Loại phòng "${deleting.TenLoaiPhong}" sẽ bị xóa. Chỉ xóa được khi không còn phòng nào thuộc loại này.` : ''}
        confirmText="Xóa"
        cancelText="Giữ lại"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
