// MH22 – Yêu cầu chờ phê duyệt (UC21)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Select from '../../components/Select';
import Timeline from '../../components/Timeline';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import approvalApi from '../../services/approvalApi';
import roomApi from '../../services/roomApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import fileUrl from '../../utils/fileUrl';
import { APPROVAL_TYPES, approvalTypeLabel, historyLabel, roleLabel } from '../../constants/approval';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

const STATUS_TABS = [
  { value: 'CHO_DUYET', label: 'Chờ duyệt' },
  { value: 'DA_DUYET', label: 'Đã duyệt' },
  { value: 'TU_CHOI', label: 'Từ chối' },
  { value: 'TRA_VE', label: 'Trả về' },
];
// Các chip lọc theo thiết kế MH22; các loại khác vẫn xem được ở chip "Tất cả"
const MAIN_TYPES = ['HOAN_TIEN', 'DEN_BU', 'GIAM_GIA', 'DOI_CHINH_SACH_GIA'];

function ContextInfo({ item }) {
  const c = item.thamChieu;
  if (!c) return <p className="muted">Mã tham chiếu: {item.MaThamChieu}</p>;
  const rows = {
    HOAN_TIEN: [['Đơn', c.maDP], ['Khách', `${c.khach || ''} · ${c.soDienThoai || ''}`], ['Phòng', c.phong], ['Thời gian', `${formatDate(c.ngayNhan)} – ${formatDate(c.ngayTra)}`]],
    DEN_BU: [['Phòng', c.phong], ['Hồ sơ / đơn', `${c.maHoSo || '—'} / ${c.maDP || '—'}`], ['Hư hỏng', c.moTa], ['Kiểm tra lúc', formatDateTime(c.thoiGian)]],
    GIAM_GIA: [['Hóa đơn', c.maHD], ['Đơn', c.maDP], ['Tạm tính', formatMoney(c.tamTinh)], ['Tỷ lệ giảm', c.phanTram != null ? `${c.phanTram}%` : '—']],
    DOI_CHINH_SACH_GIA: [['Loại phòng', c.tenLoaiPhong], ['Homestay', c.homestay], ['Giá lúc đề xuất', c.giaCu != null ? formatMoney(c.giaCu) : '—'], ['Giá hiện tại', formatMoney(c.giaHienTai)], ['Giá đề xuất / đêm', formatMoney(c.giaMoi)], ['Phòng áp giá mới', `${c.soPhongTheoGiaLoai ?? 0} / ${c.soPhong ?? 0} phòng (phòng đặt giá riêng giữ nguyên; đơn đã đặt giữ giá cũ)`]],
    VAT_TU: [['Vật tư', `${c.maVT} – ${c.tenVT}`], ['Tồn hiện tại', `${c.tonHienTai} ${c.donVi}`], ['Ngưỡng tối thiểu', `${c.nguong} ${c.donVi}`]],
  }[item.Loai];
  if (!rows) return null;
  return (
    <>
      <dl className="kv">
        {rows.map(([k, v]) => [<dt key={`${k}-t`}>{k}</dt>, <dd key={`${k}-d`}>{v || '—'}</dd>])}
      </dl>
      {item.Loai === 'DEN_BU' && (c.hinhAnh || []).length > 0 && (
        <div className="thumbs" style={{ marginTop: 12 }}>
          {c.hinhAnh.map((src) => (
            <a key={src} className="thumb" href={fileUrl(src)} target="_blank" rel="noreferrer">
              <img src={fileUrl(src)} alt="Ảnh minh chứng" />
            </a>
          ))}
        </div>
      )}
    </>
  );
}

// Lễ tân đề xuất đổi giá một loại phòng; chủ homestay duyệt thì giá mới được áp ngay
function PriceProposalModal({ open, onClose, onCreated }) {
  const [types, setTypes] = useState([]);
  const [form, setForm] = useState({ maLoaiPhong: '', giaMoi: '', lyDo: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ maLoaiPhong: '', giaMoi: '', lyDo: '' });
    roomApi
      .listTypes()
      .then(({ data: res }) => setTypes(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [open]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const type = types.find((t) => String(t.MaLoaiPhong) === form.maLoaiPhong);

  async function submit() {
    const giaMoi = Number(form.giaMoi);
    if (!type) return toast.error('Chọn loại phòng');
    if (!Number.isInteger(giaMoi) || giaMoi < 10000) return toast.error('Giá mới phải từ 10.000 đ trở lên');
    if (form.lyDo.trim().length < 3) return toast.error('Nhập lý do đề xuất');
    setBusy(true);
    try {
      await approvalApi.create({ loai: 'DOI_CHINH_SACH_GIA', maThamChieu: String(type.MaLoaiPhong), soTien: giaMoi, lyDo: form.lyDo.trim() });
      toast.success('Đã gửi đề xuất cho chủ homestay');
      onCreated();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Đề xuất đổi giá phòng"
      width={480}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button disabled={busy} onClick={submit}>Gửi đề xuất</Button>
        </>
      }
    >
      <div className="grid">
        <Select
          label="Loại phòng"
          required
          placeholder="Chọn loại phòng"
          options={types.map((t) => ({ value: String(t.MaLoaiPhong), label: `${t.TenLoaiPhong} – ${t.homestay?.TenHomestay || ''}` }))}
          value={form.maLoaiPhong}
          onChange={set('maLoaiPhong')}
          hint={type ? `Giá hiện tại: ${formatMoney(type.GiaCoBan)} / đêm` : undefined}
        />
        <Input label="Giá mới mỗi đêm (đ)" required type="number" min={10000} step={10000} value={form.giaMoi} onChange={set('giaMoi')} />
        <Input label="Lý do" required multiline rows={3} placeholder="VD: Mùa cao điểm Tết, các homestay quanh khu đều tăng giá" value={form.lyDo} onChange={set('lyDo')} />
      </div>
    </Modal>
  );
}

export default function MH22ApprovalPage() {
  const { can } = useAuth();
  // Lễ tân xem được yêu cầu mình gửi nhưng không có quyền duyệt
  const canDecide = can(CN.PHE_DUYET, ACTION.DUYET);
  // Lễ tân (quyền thêm) đề xuất đổi giá phòng; các loại khác do nghiệp vụ tự tạo (hủy đơn, dọn phòng, trả phòng, kho)
  const canPropose = can(CN.PHE_DUYET, ACTION.THEM);
  const [proposing, setProposing] = useState(false);
  const [loai, setLoai] = useState('');
  const [trangThai, setTrangThai] = useState('CHO_DUYET');
  const [data, setData] = useState({ rows: null, counts: {} });
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [yKien, setYKien] = useState('');
  const [nhaCungCap, setNhaCungCap] = useState(''); // khi duyệt bổ sung vật tư
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data: res } = await approvalApi.list({ loai: loai || undefined, trangThai });
      setData({ rows: res.data, counts: res.meta.counts || {} });
      setSelectedId((id) => (res.data.some((r) => r.MaYC === id) ? id : res.data[0]?.MaYC || null));
    } catch (err) {
      toast.error(getErrorMessage(err));
      setData({ rows: [], counts: {} });
    }
  }, [loai, trangThai]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    setDetail(null);
    setYKien('');
    setNhaCungCap('');
    setError('');
    approvalApi
      .get(selectedId)
      .then(({ data: res }) => setDetail(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [selectedId]);

  async function decide(action) {
    if (action !== 'approve' && !yKien.trim()) {
      setError('Nhập ý kiến khi từ chối hoặc trả về');
      return;
    }
    if (action === 'approve' && detail.Loai === 'VAT_TU' && nhaCungCap.trim().length < 2) {
      toast.error('Nhập nhà cung cấp trước khi duyệt bổ sung vật tư');
      return;
    }
    setBusy(true);
    try {
      const call = { approve: approvalApi.approve, reject: approvalApi.reject, return: approvalApi.returnBack }[action];
      await call(detail.MaYC, yKien.trim(), action === 'approve' ? nhaCungCap.trim() : undefined);
      toast.success({ approve: 'Đã phê duyệt', reject: 'Đã từ chối', return: 'Đã trả về người đề xuất' }[action]);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const totalPending = Object.values(data.counts).reduce((s, n) => s + n, 0);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Tài chính &amp; báo cáo</span>
          <span>Phê duyệt</span>
        </div>
        <div className="row-between">
          <h1 className="pg-title">Yêu cầu chờ phê duyệt</h1>
          {canPropose && <Button onClick={() => setProposing(true)}>+ Đề xuất đổi giá phòng</Button>}
        </div>
      </div>

      <PriceProposalModal
        open={proposing}
        onClose={() => setProposing(false)}
        onCreated={() => {
          setProposing(false);
          setLoai('DOI_CHINH_SACH_GIA');
          setTrangThai('CHO_DUYET');
          load();
        }}
      />

      <div className="row">
        <button type="button" className={`chip ${loai === '' ? 'active' : ''}`} onClick={() => setLoai('')}>Tất cả ({totalPending})</button>
        {APPROVAL_TYPES.filter((t) => MAIN_TYPES.includes(t.value) || data.counts[t.value]).map((t) => (
          <button key={t.value} type="button" className={`chip ${loai === t.value ? 'active' : ''}`} onClick={() => setLoai(t.value)}>
            {t.label} ({data.counts[t.value] || 0})
          </button>
        ))}
      </div>

      <div className="tabs">
        {STATUS_TABS.map((s) => (
          <button key={s.value} type="button" className={`tab ${trangThai === s.value ? 'active' : ''}`} onClick={() => setTrangThai(s.value)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="split-4-8">
        <div className="grid" style={{ gap: 8 }}>
          {!data.rows ? (
            <Skeleton rows={6} />
          ) : data.rows.length === 0 ? (
            <EmptyState title="Không có yêu cầu" description="Yêu cầu mới từ lễ tân, nhân viên sẽ hiện ở đây." />
          ) : (
            data.rows.map((r) => (
              <button key={r.MaYC} type="button" className={`list-item ${selectedId === r.MaYC ? 'active' : ''}`} onClick={() => setSelectedId(r.MaYC)} style={{ textAlign: 'left' }}>
                <div className="row-between">
                  <strong>{approvalTypeLabel(r.Loai)} – {r.DuLieu?.tenLoaiPhong || r.MaThamChieu}</strong>
                  {r.SoTien > 0 && <span className="money">{formatMoney(r.SoTien)}</span>}
                </div>
                <div className="muted">
                  {r.nguoiDeXuatTen || `Người dùng #${r.NguoiDeXuat}`} · {formatDateTime(r.NgayTao)}
                </div>
              </button>
            ))
          )}
        </div>

        {selectedId && (
          <Card title={detail ? `${approvalTypeLabel(detail.Loai)} – ${detail.DuLieu?.tenLoaiPhong || detail.MaThamChieu}` : 'Chi tiết'} extra={detail && <StatusBadge type="approval" status={detail.TrangThai} />}>
            {!detail ? (
              <Skeleton rows={8} />
            ) : (
              <div className="grid">
                <p style={{ margin: 0, fontSize: 16 }}>
                  {detail.LyDo}
                  {detail.SoTien > 0 && <> – <strong className="money">{formatMoney(detail.SoTien)}</strong></>}
                </p>
                <p className="muted" style={{ margin: 0 }}>
                  Đề xuất bởi {detail.nguoiDeXuatTen || `#${detail.NguoiDeXuat}`}
                  {detail.nguoiDeXuatChucVu ? ` (${roleLabel(detail.nguoiDeXuatChucVu)})` : ''} lúc {formatDateTime(detail.NgayTao)}
                </p>
                <ContextInfo item={detail} />

                <h4 style={{ margin: '8px 0 0' }}>Dòng thời gian xử lý</h4>
                <Timeline
                  items={(detail.LichSu || []).map((h) => ({
                    time: formatDateTime(h.thoiGian),
                    title: historyLabel(h.hanhDong),
                    description: h.ghiChu || '',
                  }))}
                />

                {canDecide && detail.TrangThai === 'CHO_DUYET' ? (
                  <>
                    {detail.Loai === 'VAT_TU' && (
                      <Input
                        label="Nhà cung cấp"
                        required
                        placeholder="VD: Cửa hàng Đồ vải Thanh Bình"
                        value={nhaCungCap}
                        onChange={(e) => setNhaCungCap(e.target.value)}
                        hint="Duyệt xong hệ thống nhập kho ngay theo số lượng đề xuất"
                      />
                    )}
                    <Input
                      label="Ý kiến người duyệt"
                      multiline
                      rows={3}
                      value={yKien}
                      onChange={(e) => {
                        setYKien(e.target.value);
                        setError('');
                      }}
                      error={error}
                      hint="Bắt buộc khi Từ chối hoặc Trả về"
                    />
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <Button variant="danger" disabled={busy} onClick={() => decide('reject')}>Từ chối</Button>
                      <Button variant="secondary" disabled={busy} onClick={() => decide('return')}>Trả về</Button>
                      <Button disabled={busy} onClick={() => decide('approve')}>Phê duyệt</Button>
                    </div>
                  </>
                ) : (
                  detail.YKien && <div className="alert alert-info">Ý kiến: {detail.YKien}</div>
                )}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
