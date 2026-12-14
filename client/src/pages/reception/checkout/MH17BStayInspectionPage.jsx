// MH17B – Hồ sơ lưu trú và kiểm tra phòng (UC16, bước 2). Đường dẫn: /le-tan/tra-phong/:maHoSo
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/Button';
import Card from '../../../components/Card';
import Select from '../../../components/Select';
import NumberStepper from '../../../components/NumberStepper';
import Modal from '../../../components/Modal';
import Timeline from '../../../components/Timeline';
import Skeleton from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { toast } from '../../../components/Toast';
import stayApi from '../../../services/stayApi';
import serviceApi from '../../../services/serviceApi';
import housekeepingApi from '../../../services/housekeepingApi';
import formatMoney from '../../../utils/formatMoney';
import formatDateTime, { formatTime } from '../../../utils/formatDateTime';
import getErrorMessage from '../../../utils/getErrorMessage';
import fileUrl from '../../../utils/fileUrl';
import { todayStr } from '../../../utils/dateOnly';
import { PATHS, toPath } from '../../../constants/paths';
import CheckoutProgress from './CheckoutProgress';
import { EarlyCheckoutDialog, LateCheckoutBanner, UndoCheckoutDialog } from './MH17FExceptionDialogs';
import '../../../styles/pages.css';

const METHOD_LABELS = { TIEN_MAT: 'tiền mặt', CHUYEN_KHOAN: 'chuyển khoản', VI_DIEN_TU: 'ví điện tử' };
const COMPENSATION_TEXT = {
  CHO_DUYET: 'đã gửi chủ homestay duyệt',
  DA_DUYET: 'Chủ homestay đã duyệt',
  TU_CHOI: 'Chủ homestay từ chối',
};

function AddServiceDrawer({ open, maHoSo, onClose, onSaved }) {
  const [services, setServices] = useState([]);
  const [maDV, setMaDV] = useState('');
  const [soLuong, setSoLuong] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMaDV('');
    setSoLuong(1);
    serviceApi.list({ dangCungCap: true }).then(({ data }) => setServices(data.data)).catch(() => {});
  }, [open]);

  const chosen = services.find((s) => String(s.MaDV) === maDV);

  async function save() {
    setSaving(true);
    try {
      await stayApi.recordServices(maHoSo, { items: [{ maDV: Number(maDV), soLuong }] });
      toast.success(`Đã thêm ${chosen.TenDV} × ${soLuong}`);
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
      width={420}
      title="Thêm dịch vụ phát sinh"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Hủy</Button>
          <Button onClick={save} disabled={!chosen || saving}>Thêm</Button>
        </>
      }
    >
      <div className="grid">
        <Select
          label="Dịch vụ"
          value={maDV}
          placeholder="Chọn dịch vụ"
          onChange={(e) => setMaDV(e.target.value)}
          options={services.map((s) => ({ value: String(s.MaDV), label: `${s.TenDV} – ${formatMoney(s.DonGia)}/${s.DonViTinh}` }))}
        />
        <NumberStepper label="Số lượng" value={soLuong} min={1} max={50} onChange={setSoLuong} />
        {chosen && <p>Thành tiền: <strong className="money">{formatMoney(chosen.DonGia * soLuong)}</strong></p>}
      </div>
    </Modal>
  );
}

function InspectionResult({ task, minibar }) {
  const damaged = task.KetQua === 'HU_HONG';
  return (
    <div style={{ padding: 16, borderRadius: 8, border: `2px solid ${damaged ? '#DC2626' : '#16A34A'}` }}>
      <div className="row-between" style={{ marginBottom: 8 }}>
        <strong>{damaged ? 'Có hư hỏng' : 'Đạt'}</strong>
        <span className="muted">{formatDateTime(task.ThoiGianKetThuc)}</span>
      </div>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {(task.Checklist || []).map((c) => (
          <li key={c.ten}>{c.ten} {c.dat === false ? '✖' : c.dat === true ? '✔' : '–'}</li>
        ))}
        {minibar.map((d) => (
          <li key={d.MaSD}>Minibar: dùng {d.SoLuong} {d.dichVu?.TenDV?.toLowerCase()}</li>
        ))}
        {damaged && <li>Đồ dùng: {task.MoTaHuHong} ✖</li>}
      </ul>
      {(task.HinhAnh || []).length > 0 && (
        <div className="thumbs" style={{ marginTop: 8 }}>
          {task.HinhAnh.map((src) => (
            <a key={src} href={fileUrl(src)} target="_blank" rel="noreferrer" className="thumb">
              <img src={fileUrl(src)} alt="Ảnh kiểm tra phòng" />
            </a>
          ))}
        </div>
      )}
      {task.PhiDenBu > 0 && (
        <div className={`alert ${task.TrangThaiDenBu === 'TU_CHOI' ? 'alert-info' : 'alert-error'}`} style={{ marginTop: 8 }}>
          Phí đền bù đề xuất {formatMoney(task.PhiDenBu)} – {COMPENSATION_TEXT[task.TrangThaiDenBu] || task.TrangThaiDenBu}
          {task.GhiChuDuyet ? `: ${task.GhiChuDuyet}` : ''}
        </div>
      )}
    </div>
  );
}

export default function MH17BStayInspectionPage() {
  const { maHoSo } = useParams();
  const navigate = useNavigate();
  const [stay, setStay] = useState(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [earlyOpen, setEarlyOpen] = useState(false);
  const [undoOpen, setUndoOpen] = useState(false);

  const load = useCallback(() => {
    stayApi
      .get(maHoSo)
      .then(({ data }) => setStay(data.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, [maHoSo]);

  useEffect(() => {
    load();
  }, [load]);

  // Đang chờ nhân viên thì tự làm mới để thấy kết quả
  useEffect(() => {
    if (stay?.TrangThai !== 'DANG_KIEM_TRA') return undefined;
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [stay?.TrangThai, load]);

  async function requestInspection() {
    setSending(true);
    try {
      await housekeepingApi.requestInspection(maHoSo);
      toast.success('Đã gửi yêu cầu kiểm tra cho nhân viên');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  // Hồ sơ đã trả phòng thì chuyển sang màn hoàn tất
  useEffect(() => {
    if (stay?.TrangThai === 'DA_TRA_PHONG') navigate(toPath(PATHS.CHECK_OUT_DONE, { maHoSo }), { replace: true });
  }, [stay?.TrangThai, navigate, maHoSo]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!stay || stay.TrangThai === 'DA_TRA_PHONG') return <Skeleton rows={12} />;

  const task = stay.kiemTra;
  const minibar = stay.dichVus.filter((d) => d.GhiChu === 'Minibar');
  const otherServices = stay.dichVus.filter((d) => d.GhiChu !== 'Minibar');
  const ready = stay.TrangThai === 'SAN_SANG_THANH_TOAN';
  const timeline = task
    ? [
        { time: formatTime(task.ThoiGianYeuCau), title: 'Lễ tân gửi yêu cầu' },
        task.ThoiGianBatDau && { time: formatTime(task.ThoiGianBatDau), title: `Nhân viên nhận việc${task.NguoiThucHien ? ` (NV ${task.NguoiThucHien})` : ''}` },
        task.ThoiGianKetThuc && { time: formatTime(task.ThoiGianKetThuc), title: 'Có kết quả' },
      ].filter(Boolean)
    : [];

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Trả phòng</span>
          <span>{stay.MaHoSo}</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Trả phòng {stay.phong?.SoPhong} – {stay.MaHoSo}</h1>
          <div className="pg-actions">
            {stay.datPhong.NgayTra > todayStr() && <Button variant="secondary" onClick={() => setEarlyOpen(true)}>Khách trả sớm</Button>}
            {stay.TrangThai !== 'DANG_LUU_TRU' && <Button variant="ghost" onClick={() => setUndoOpen(true)}>Hủy thao tác trả phòng</Button>}
            <Button variant="secondary" onClick={() => navigate(PATHS.CHECK_OUT_LIST)}>Quay lại danh sách</Button>
          </div>
        </div>
      </div>
      <CheckoutProgress step={1} />
      <LateCheckoutBanner stay={stay} onDone={load} />

      <div className="split-8-4">
        <div className="grid">
          <Card title="Thông tin lưu trú">
            <dl className="kv">
              <dt>Khách</dt>
              <dd>{stay.khachHang?.HoTen}</dd>
              <dt>CCCD</dt>
              <dd>{stay.CCCDDoiChieu}</dd>
              <dt>SĐT</dt>
              <dd>{stay.khachHang?.SoDienThoai}</dd>
              <dt>Đơn</dt>
              <dd>{stay.MaDP}</dd>
              <dt>Phòng</dt>
              <dd>{stay.phong?.SoPhong} – {stay.phong?.loaiPhong?.TenLoaiPhong}</dd>
              <dt>Nhận phòng</dt>
              <dd>{formatDateTime(stay.GioNhanThucTe)}</dd>
              <dt>Trả phòng dự kiến</dt>
              <dd>{formatDateTime(stay.traDuKien)}</dd>
              <dt>Số khách</dt>
              <dd>{stay.datPhong.SoNguoiLon} người lớn{stay.datPhong.SoTreEm ? `, ${stay.datPhong.SoTreEm} trẻ em` : ''}</dd>
              <dt>Số đêm tính tiền</dt>
              <dd>{stay.SoDemTinhTien || stay.datPhong.SoDem}{stay.SoDemTinhTien ? ` (đặt ${stay.datPhong.SoDem})` : ''}</dd>
              <dt>Tiền cọc đã thu</dt>
              <dd>{formatMoney(stay.tienCocDaThu)}{stay.phuongThucCoc ? ` (${METHOD_LABELS[stay.phuongThucCoc]})` : ''}</dd>
            </dl>
          </Card>

          <Card title="Kiểm tra phòng" extra={task && <StatusBadge type="task" status={task.TrangThai} />}>
            {!task ? (
              <div className="grid" style={{ justifyItems: 'start' }}>
                <p className="muted" style={{ margin: 0 }}>Gửi yêu cầu để nhân viên kiểm tra ga gối, thiết bị, minibar, đồ dùng.</p>
                <Button onClick={requestInspection} disabled={sending}>Gửi yêu cầu kiểm tra cho nhân viên</Button>
              </div>
            ) : (
              <div className="grid">
                <Timeline items={timeline} />
                {task.TrangThai === 'HOAN_TAT' ? (
                  <InspectionResult task={task} minibar={minibar} />
                ) : (
                  <div className="grid">
                    <StatusBadge type="stay" status="DANG_KIEM_TRA" />
                    <Skeleton rows={3} />
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>

        <Card
          title="Dịch vụ đã ghi nhận"
          extra={<Button size="sm" variant="ghost" onClick={() => setAddOpen(true)}>+ Thêm dịch vụ phát sinh</Button>}
        >
          {stay.dichVus.length === 0 ? (
            <p className="muted">Chưa có dịch vụ.</p>
          ) : (
            [...otherServices, ...minibar].map((d) => (
              <div key={d.MaSD} className="row-between" style={{ padding: '6px 0', borderBottom: '1px solid #F1F5F9' }}>
                <span>{d.dichVu?.TenDV} × {d.SoLuong} {d.dichVu?.DonViTinh}{d.GhiChu === 'Minibar' ? ' (minibar)' : ''}</span>
                <strong>{formatMoney(d.ThanhTien)}</strong>
              </div>
            ))
          )}
          <div className="row-between" style={{ marginTop: 12 }}>
            <span>Tổng dịch vụ</span>
            <strong className="money">{formatMoney(stay.tongDichVu)}</strong>
          </div>
        </Card>
      </div>

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        {!ready && <span className="muted">Chờ kết quả kiểm tra phòng</span>}
        <Button size="lg" disabled={!ready} onClick={() => navigate(toPath(PATHS.CHECK_OUT_BILL, { maHoSo }))}>
          Tiếp tục: Lập bảng kê
        </Button>
      </div>

      <AddServiceDrawer
        open={addOpen}
        maHoSo={maHoSo}
        onClose={() => setAddOpen(false)}
        onSaved={() => {
          setAddOpen(false);
          load();
        }}
      />
      {earlyOpen && (
        <EarlyCheckoutDialog
          open
          stay={stay}
          onClose={() => setEarlyOpen(false)}
          onDone={() => {
            setEarlyOpen(false);
            load();
          }}
        />
      )}
      <UndoCheckoutDialog
        open={undoOpen}
        stay={stay}
        onClose={() => setUndoOpen(false)}
        onDone={() => {
          setUndoOpen(false);
          load();
        }}
      />
    </div>
  );
}
