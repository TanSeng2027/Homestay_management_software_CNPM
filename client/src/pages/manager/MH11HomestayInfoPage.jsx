// MH11 – Thông tin Homestay (UC11, BM02)
import { useEffect, useRef, useState } from 'react';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Card from '../../components/Card';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import homestayApi from '../../services/homestayApi';
import { AMENITIES } from '../../constants/amenities';
import getErrorMessage from '../../utils/getErrorMessage';
import fileUrl from '../../utils/fileUrl';
import '../../styles/pages.css';

const EMPTY_FORM = {
  tenHomestay: '',
  diaChi: '',
  khuVuc: '',
  moTa: '',
  gioNhanPhong: '14:00',
  gioTraPhong: '12:00',
  hotline: '',
  tienNghi: [],
  hinhAnh: [],
};
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function toForm(h) {
  return {
    tenHomestay: h.TenHomestay || '',
    diaChi: h.DiaChi || '',
    khuVuc: h.KhuVuc || '',
    moTa: h.MoTa || '',
    gioNhanPhong: h.GioNhanPhong || '14:00',
    gioTraPhong: h.GioTraPhong || '12:00',
    hotline: h.Hotline || '',
    tienNghi: h.TienNghi || [],
    hinhAnh: h.HinhAnh || [],
  };
}

function validate(form) {
  const errors = {};
  if (!form.tenHomestay.trim()) errors.tenHomestay = 'Vui lòng nhập tên homestay';
  if (!form.diaChi.trim()) errors.diaChi = 'Vui lòng nhập địa chỉ';
  if (!TIME_RE.test(form.gioNhanPhong)) errors.gioNhanPhong = 'Giờ có dạng HH:mm, ví dụ 14:00';
  if (!TIME_RE.test(form.gioTraPhong)) errors.gioTraPhong = 'Giờ có dạng HH:mm, ví dụ 12:00';
  if (form.hotline && !/^(?:\d[\s.-]?){8,10}\d$/.test(form.hotline.trim())) errors.hotline = 'Hotline gồm 9–11 chữ số (có thể cách bằng khoảng trắng)';
  return errors;
}

export default function MH11HomestayInfoPage() {
  const [homestay, setHomestay] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    homestayApi
      .listMine()
      .then(({ data }) => {
        const first = data.data[0];
        if (first) {
          setHomestay(first);
          setForm(toForm(first));
        }
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const setField = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const toggleAmenity = (value) =>
    setForm((f) => ({
      ...f,
      tienNghi: f.tienNghi.includes(value) ? f.tienNghi.filter((v) => v !== value) : [...f.tienNghi, value],
    }));

  const setCover = (index) =>
    setForm((f) => ({ ...f, hinhAnh: f.hinhAnh.map((img, i) => ({ ...img, laAnhBia: i === index })) }));

  const removeImage = (index) =>
    setForm((f) => ({ ...f, hinhAnh: f.hinhAnh.filter((_, i) => i !== index) }));

  async function save() {
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) throw new Error('INVALID_FORM');
    const { data } = homestay
      ? await homestayApi.update(homestay.MaHomestay, form)
      : await homestayApi.create(form);
    setHomestay(data.data);
    setForm(toForm(data.data));
    return data.data;
  }

  async function handleSaveDraft() {
    setSaving(true);
    try {
      await save();
      toast.success('Đã lưu thông tin homestay');
    } catch (err) {
      if (err.message !== 'INVALID_FORM') toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit() {
    setSaving(true);
    try {
      const saved = await save();
      const { data } = await homestayApi.submit(saved.MaHomestay);
      setHomestay(data.data);
      toast.success('Đã gửi kiểm duyệt. Quản trị viên sẽ xem xét hồ sơ.');
    } catch (err) {
      if (err.message !== 'INVALID_FORM') toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleFiles(files) {
    if (!files?.length) return;
    setSaving(true);
    try {
      const target = homestay || (await save());
      const { data } = await homestayApi.uploadImages(target.MaHomestay, files);
      setHomestay(data.data);
      setForm((f) => ({ ...f, hinhAnh: data.data.HinhAnh }));
      toast.success(`Đã tải lên ${files.length} ảnh`);
    } catch (err) {
      if (err.message !== 'INVALID_FORM') toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Skeleton rows={8} />;

  const status = homestay?.TrangThaiDuyet || 'NHAP';
  const canSubmit = ['NHAP', 'TU_CHOI'].includes(status);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Homestay, phòng &amp; nhân sự</span>
          <span>Thông tin Homestay</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Thông tin Homestay</h1>
          <StatusBadge type="homestay" status={status} />
        </div>
      </div>

      {status === 'CHO_DUYET' && (
        <div className="alert alert-warning">
          Hồ sơ đang chờ duyệt. Thay đổi sẽ hiển thị cho khách sau khi Quản trị viên duyệt.
        </div>
      )}
      {status === 'TU_CHOI' && (
        <div className="alert alert-error">
          Hồ sơ bị từ chối: {homestay.LyDoTuChoi || 'không có lý do'}. Vui lòng chỉnh sửa và gửi lại.
        </div>
      )}

      <Card title="Thông tin chung">
        <div className="grid cols-2">
          <Input label="Tên Homestay" required value={form.tenHomestay} onChange={setField('tenHomestay')} error={errors.tenHomestay} />
          <Input label="Địa chỉ" required value={form.diaChi} onChange={setField('diaChi')} error={errors.diaChi} placeholder="Phường 4, Đà Lạt" />
          <Input label="Khu vực" value={form.khuVuc} onChange={setField('khuVuc')} placeholder="Đà Lạt" />
          <Input label="Hotline" value={form.hotline} onChange={setField('hotline')} error={errors.hotline} />
          <Input label="Giờ nhận phòng" value={form.gioNhanPhong} onChange={setField('gioNhanPhong')} error={errors.gioNhanPhong} placeholder="14:00" />
          <Input label="Giờ trả phòng" value={form.gioTraPhong} onChange={setField('gioTraPhong')} error={errors.gioTraPhong} placeholder="12:00" />
          <div className="span-2">
            <Input label="Mô tả" multiline rows={5} value={form.moTa} onChange={setField('moTa')} placeholder="Phong cách mộc mạc, view thung lũng đồi thông…" />
          </div>
        </div>
      </Card>

      <Card title="Tiện nghi">
        <div className="row">
          {AMENITIES.map((a) => (
            <button key={a.value} type="button" className={`chip ${form.tienNghi.includes(a.value) ? 'active' : ''}`} onClick={() => toggleAmenity(a.value)}>
              {a.label}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Hình ảnh" extra={<span className="muted">Chọn một ảnh làm ảnh bìa</span>}>
        <div
          className={`dropzone ${dragOver ? 'over' : ''}`}
          onClick={() => fileInput.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFiles(e.dataTransfer.files);
          }}
        >
          Kéo thả ảnh vào đây hoặc bấm để chọn (JPG, PNG, WEBP, tối đa 5 MB/ảnh)
          <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => handleFiles(e.target.files)} />
        </div>
        {form.hinhAnh.length > 0 && (
          <div className="thumbs" style={{ marginTop: 16 }}>
            {form.hinhAnh.map((img, i) => (
              <div key={img.duongDan} className={`thumb ${img.laAnhBia ? 'cover' : ''}`}>
                <img src={fileUrl(img.duongDan)} alt={`Ảnh ${i + 1}`} />
                <div className="thumb-actions">
                  <button type="button" onClick={() => setCover(i)}>{img.laAnhBia ? '★ Ảnh bìa' : 'Đặt làm bìa'}</button>
                  <button type="button" onClick={() => removeImage(i)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="pg-actions" style={{ justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={handleSaveDraft} disabled={saving}>Lưu nháp</Button>
        <Button onClick={handleSubmit} disabled={saving || !canSubmit}>Gửi kiểm duyệt</Button>
      </div>
    </div>
  );
}
