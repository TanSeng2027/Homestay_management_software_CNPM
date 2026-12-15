// MH19 – Phòng cần dọn (Nhân viên, UC18)
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import Skeleton from '../../components/Skeleton';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import housekeepingApi from '../../services/housekeepingApi';
import serviceApi from '../../services/serviceApi';
import getErrorMessage from '../../utils/getErrorMessage';
import { formatTime } from '../../utils/formatDateTime';
import '../../styles/pages.css';

const SUPPLY_REQUEST_PATH = '/buong-phong/vat-tu'; // MH20 của Nam
const MINIBAR_UNITS = ['chai', 'lon', 'ly', 'gói', 'hộp', 'cốc'];

function minutesSince(value) {
  return value ? Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000)) : 0;
}

function TaskCard({ title, subtitle, badge, lines = [], action }) {
  return (
    <div style={{ padding: 12, borderRadius: 8, border: '1px solid #E2E8F0', background: '#fff' }}>
      <div className="row-between">
        <strong style={{ fontSize: 22 }}>{title}</strong>
        {badge}
      </div>
      <div className="muted">{subtitle}</div>
      {lines.filter(Boolean).map((line) => (
        <div key={line} style={{ fontSize: 13, marginTop: 4 }}>{line}</div>
      ))}
      {action && <div style={{ marginTop: 10 }}>{action}</div>}
    </div>
  );
}

function Column({ title, count, tone, children }) {
  return (
    <div style={{ background: '#F1F5F9', borderRadius: 8, padding: 12, minHeight: 360, borderTop: tone ? `3px solid ${tone}` : undefined }}>
      <div className="row-between" style={{ marginBottom: 12 }}>
        <strong>{title}</strong>
        <span className="chip" style={{ cursor: 'default', padding: '0 10px' }}>{count}</span>
      </div>
      <div className="grid" style={{ gap: 10 }}>{children}</div>
    </div>
  );
}

function WorkDrawer({ task, checklistTemplate, onClose, onDone }) {
  const [checklist, setChecklist] = useState([]);
  const [ketQua, setKetQua] = useState('DAT');
  const [moTa, setMoTa] = useState('');
  const [phi, setPhi] = useState('');
  const [files, setFiles] = useState([]);
  const [minibarOptions, setMinibarOptions] = useState([]);
  const [minibar, setMinibar] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [, tick] = useState(0);

  const isInspection = task?.loai === 'KIEM_TRA_TRA_PHONG';
  // Danh sách tự làm mới mỗi phút tạo object mới: chỉ đặt lại biểu mẫu khi mở VIỆC KHÁC,
  // không xóa phần đang nhập (hư hỏng, phí, minibar) mỗi lần tải lại.
  const taskKey = task ? `${task.maPhong}|${task.loai}|${task.batDau}` : null;
  const templateRef = useRef(checklistTemplate);
  templateRef.current = checklistTemplate;

  useEffect(() => {
    if (!task) return undefined;
    const names = templateRef.current?.[task.loai] || [];
    setChecklist(names.map((ten) => ({ ten, dat: true })));
    setKetQua('DAT');
    setMoTa('');
    setPhi('');
    setFiles([]);
    setMinibar([]);
    setErrors({});
    if (isInspection) {
      serviceApi
        .list({ nhomDV: 'AN_UONG', dangCungCap: true })
        .then(({ data }) => {
          // Minibar chỉ gồm đồ đóng sẵn (chai, lon, ly, gói…), không gồm suất ăn, lẩu, set BBQ
          const doUong = data.data.filter((s) => MINIBAR_UNITS.includes(String(s.DonViTinh || '').toLowerCase()));
          setMinibarOptions(doUong.length ? doUong : data.data);
        })
        .catch(() => {});
    }
    const timer = setInterval(() => tick((n) => n + 1), 30000); // cập nhật đồng hồ
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskKey]);

  async function handleFinish() {
    const e = {};
    if (ketQua === 'HU_HONG' && !moTa.trim()) e.moTa = 'Mô tả hư hỏng là bắt buộc';
    const chuaXong = checklist.filter((x) => !x.dat).map((x) => x.ten);
    if (ketQua === 'DAT' && chuaXong.length) e.checklist = `Còn mục chưa xong: ${chuaXong.join(', ')}. Làm xong hoặc chọn "Có hư hỏng".`;
    if (phi && !(Number(phi) >= 0)) e.phi = 'Phí đền bù không hợp lệ';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await housekeepingApi.finish(
        task.maPhong,
        {
          ketQua,
          checklist,
          moTaHuHong: ketQua === 'HU_HONG' ? moTa : undefined,
          phiDenBu: ketQua === 'HU_HONG' ? Number(phi) || 0 : 0,
          minibar: isInspection ? minibar.filter((x) => x.maDV && x.soLuong > 0) : undefined,
        },
        files,
      );
      toast.success(
        isInspection
          ? `Đã gửi kết quả kiểm tra ${task.soPhong} cho Lễ tân`
          : `Phòng ${task.soPhong} ${ketQua === 'DAT' ? 'đã sẵn sàng' : 'chuyển sang Bảo trì và gửi chủ homestay duyệt'}`,
      );
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={Boolean(task)}
      variant="drawer"
      width={480}
      title={task ? `${isInspection ? 'Kiểm tra' : 'Dọn'} phòng ${task.soPhong}` : ''}
      onClose={onClose}
      footer={<Button size="lg" onClick={handleFinish} disabled={saving}>Hoàn tất</Button>}
    >
      {task && (
        <div className="grid">
          <div className="alert alert-info">
            Bắt đầu {formatTime(task.batDau)} · đã {minutesSince(task.batDau)} phút
          </div>
          <div>
            <strong>Danh sách việc</strong>
            {checklist.map((item, i) => (
              <label key={item.ten} className="check" style={{ padding: '6px 0' }}>
                <input
                  type="checkbox"
                  checked={item.dat}
                  onChange={(e) => setChecklist((list) => list.map((x, j) => (j === i ? { ...x, dat: e.target.checked } : x)))}
                />
                {item.ten}
              </label>
            ))}
            {errors.checklist && <p className="error-text" role="alert">{errors.checklist}</p>}
          </div>

          {isInspection && (
            <div className="grid">
              <strong>Minibar khách đã dùng</strong>
              {minibar.map((row, i) => (
                <div key={i} className="row">
                  <div style={{ flex: 1 }}>
                    <Select
                      value={String(row.maDV || '')}
                      placeholder="Chọn đồ minibar"
                      onChange={(e) => setMinibar((list) => list.map((x, j) => (j === i ? { ...x, maDV: Number(e.target.value) } : x)))}
                      options={minibarOptions.map((s) => ({ value: String(s.MaDV), label: s.TenDV }))}
                    />
                  </div>
                  <Input type="number" min={0} value={String(row.soLuong)} onChange={(e) => setMinibar((list) => list.map((x, j) => (j === i ? { ...x, soLuong: Number(e.target.value) } : x)))} />
                </div>
              ))}
              <Button size="sm" variant="ghost" onClick={() => setMinibar((list) => [...list, { maDV: null, soLuong: 1 }])}>+ Thêm đồ minibar</Button>
            </div>
          )}

          <div>
            <strong>Kết quả kiểm tra</strong>
            <div className="row" style={{ marginTop: 8 }}>
              <button type="button" className={`chip ${ketQua === 'DAT' ? 'active' : ''}`} onClick={() => setKetQua('DAT')}>Đạt</button>
              <button type="button" className={`chip ${ketQua === 'HU_HONG' ? 'active' : ''}`} onClick={() => setKetQua('HU_HONG')}>Có hư hỏng</button>
            </div>
          </div>

          {ketQua === 'HU_HONG' && (
            <div className="grid">
              <Input label="Mô tả hư hỏng" required multiline rows={3} value={moTa} onChange={(e) => setMoTa(e.target.value)} error={errors.moTa} />
              <label className="dropzone" style={{ display: 'block' }}>
                {files.length ? `Đã chọn ${files.length} ảnh` : 'Bấm để chọn ảnh hư hỏng (tối đa 5)'}
                <input type="file" accept="image/*" multiple hidden onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 5))} />
              </label>
              <Input label="Phí đền bù đề xuất (đồng)" type="number" min={0} value={phi} onChange={(e) => setPhi(e.target.value)} error={errors.phi} />
              <div className="alert alert-warning">
                {isInspection
                  ? 'Phí đền bù gửi chủ homestay duyệt, được duyệt mới tính vào hóa đơn của khách.'
                  : 'Phòng sẽ chuyển sang Bảo trì và gửi chủ homestay duyệt.'}
              </div>
            </div>
          )}

          <Link to={SUPPLY_REQUEST_PATH}>Thiếu vật tư? Đề xuất bổ sung</Link>
        </div>
      )}
    </Modal>
  );
}

export default function MH19CleaningPage() {
  const [data, setData] = useState(null);
  const [task, setTask] = useState(null);

  const load = useCallback(() => {
    housekeepingApi
      .tasks()
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60000); // tự làm mới mỗi phút để thấy yêu cầu mới của lễ tân
    return () => clearInterval(timer);
  }, [load]);

  async function startWork(card, loai) {
    try {
      const { data: res } = await housekeepingApi.start(card.maPhong);
      setTask({ ...card, loai, batDau: res.data.ThoiGianBatDau });
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (!data) return <Skeleton rows={12} />;
  const s = data.thongKe;

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Phòng cần dọn</span>
        </div>
        <h1 className="pg-title">Phòng cần dọn</h1>
      </div>

      <div className="grid cols-4">
        <StatCard label="Chờ dọn" value={s.choDon} unit="phòng" />
        <StatCard label="Đang dọn" value={s.dangDon} unit="phòng" />
        <StatCard label="Yêu cầu kiểm tra trả phòng" value={s.yeuCauKiemTra} unit="phòng" tone={s.yeuCauKiemTra ? 'warning' : 'default'} />
        <StatCard label="Bảo trì" value={s.baoTri} unit="phòng" />
      </div>

      <div className="grid cols-4" style={{ alignItems: 'start' }}>
        <Column title="Cần kiểm tra trả phòng" count={data.canKiemTra.length} tone="#D97706">
          {data.canKiemTra.map((c) => (
            <TaskCard
              key={c.maLS}
              title={c.soPhong}
              subtitle={c.loaiPhong}
              badge={<StatusBadge type="task" status={c.trangThai} />}
              lines={[`Lễ tân gửi ${formatTime(c.thoiGianYeuCau)}`, c.khach && `Khách: ${c.khach}`]}
              action={
                c.trangThai === 'CHO_NHAN' ? (
                  <Button size="lg" onClick={() => startWork(c, 'KIEM_TRA_TRA_PHONG')}>Nhận việc</Button>
                ) : (
                  <Button size="lg" variant="secondary" onClick={() => setTask({ ...c, loai: 'KIEM_TRA_TRA_PHONG' })}>Ghi kết quả</Button>
                )
              }
            />
          ))}
        </Column>
        <Column title="Chờ dọn" count={data.choDon.length}>
          {data.choDon.map((c) => (
            <TaskCard
              key={c.maPhong}
              title={c.soPhong}
              subtitle={c.loaiPhong}
              badge={<StatusBadge type="room" status={c.trangThai} />}
              lines={[c.gioKhachTra && `Khách trả ${formatTime(c.gioKhachTra)}`, c.uuTien && `Ưu tiên: ${c.uuTien}`]}
              action={<Button size="lg" onClick={() => startWork(c, 'DON_PHONG')}>Bắt đầu dọn</Button>}
            />
          ))}
        </Column>
        <Column title="Đang dọn" count={data.dangDon.length}>
          {data.dangDon.map((c) => (
            <TaskCard
              key={c.maPhong}
              title={c.soPhong}
              subtitle={c.loaiPhong}
              badge={<StatusBadge type="room" status={c.trangThai} />}
              lines={[c.batDau && `Bắt đầu ${formatTime(c.batDau)}, đã ${minutesSince(c.batDau)} phút`]}
              action={<Button size="lg" variant="secondary" onClick={() => setTask({ ...c, loai: 'DON_PHONG' })}>Ghi kết quả</Button>}
            />
          ))}
        </Column>
        <Column title="Hoàn tất hôm nay" count={data.hoanTatHomNay.length} tone="#16A34A">
          {data.hoanTatHomNay.map((c) => (
            <TaskCard key={c.maLS} title={c.soPhong} subtitle={c.loaiPhong} lines={[`Xong ${formatTime(c.ketThuc)}`, c.ketQua === 'HU_HONG' ? 'Có hư hỏng – Bảo trì' : 'Đạt']} />
          ))}
        </Column>
      </div>

      <WorkDrawer
        task={task}
        checklistTemplate={data.checklistMacDinh}
        onClose={() => setTask(null)}
        onDone={() => {
          setTask(null);
          load();
        }}
      />
    </div>
  );
}
