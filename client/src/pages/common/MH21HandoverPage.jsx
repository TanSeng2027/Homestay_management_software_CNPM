// MH21 – Giao nhận ca (UC20)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import Skeleton from '../../components/Skeleton';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import handoverApi from '../../services/handoverApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import { roleLabel } from '../../constants/approval';
import '../../styles/pages.css';

const METHOD_LABELS = { TIEN_MAT: 'tiền mặt', CHUYEN_KHOAN: 'chuyển khoản', VI_DIEN_TU: 'ví điện tử' };

function SummaryCard({ s }) {
  return (
    <Card title="Tóm tắt ca (hệ thống tổng hợp)">
      <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
        <li>{s.luotNhanPhong} lượt nhận phòng, {s.luotTraPhong} lượt trả phòng</li>
        <li>
          {s.soGiaoDich} giao dịch:{' '}
          {Object.entries(s.tienTheoPhuongThuc).filter(([, v]) => v).map(([k, v]) => `${METHOD_LABELS[k]} ${formatMoney(v)}`).join('; ') || 'chưa có'}
        </li>
      </ul>
      <h4 style={{ margin: '12px 0 4px' }}>Việc tồn</h4>
      {s.viecTon.length ? (
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {s.viecTon.map((v) => <li key={v}>{v}</li>)}
        </ul>
      ) : (
        <p className="muted" style={{ margin: 0 }}>Không có việc tồn.</p>
      )}
    </Card>
  );
}

function HandoverForm({ onSent }) {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ nguoiNhan: '', tienMatThucDem: '', noiDung: '', giaiTrinh: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    handoverApi
      .summary()
      .then(({ data }) => {
        setS(data.data);
        setForm((f) => ({ ...f, nguoiNhan: data.data.nguoiNhanGoiY[0] || '' }));
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!s) return <Skeleton rows={10} />;

  const counted = form.tienMatThucDem === '' ? null : Number(form.tienMatThucDem);
  const diff = counted == null ? null : counted - s.tienMatHeThong;
  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  async function submit() {
    const e = {};
    if (!form.nguoiNhan) e.nguoiNhan = 'Chọn người nhận ca';
    if (counted == null || counted < 0) e.tienMatThucDem = 'Nhập số tiền mặt thực đếm';
    if (form.noiDung.trim().length < 3) e.noiDung = 'Nhập nội dung bàn giao';
    if (diff && !form.giaiTrinh.trim()) e.giaiTrinh = 'Bắt buộc giải trình khi có chênh lệch';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      await handoverApi.create({ maCa: s.ca.MaCa, ngay: s.ngay, nguoiNhan: form.nguoiNhan, tienMatThucDem: counted, noiDung: form.noiDung.trim(), giaiTrinh: form.giaiTrinh });
      toast.success('Đã gửi biên bản bàn giao, chờ người nhận xác nhận');
      onSent();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h2 style={{ margin: 0, fontSize: 20 }}>
        Biên bản giao ca – {s.ca.TenCa} {s.ca.GioBatDau}–{s.ca.GioKetThuc}, {formatDate(s.ngay)}
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 24, alignItems: 'start' }}>
        <Card>
          <div className="grid">
            <Input label="Người bàn giao" value={`${s.nguoiBanGiao.HoTen} – ${roleLabel(s.nguoiBanGiao.ChucVu)}`} disabled />
            <Select
              label="Người nhận"
              required
              value={form.nguoiNhan}
              placeholder="Chọn nhân viên ca sau"
              onChange={set('nguoiNhan')}
              error={errors.nguoiNhan}
              options={s.dsNguoiNhan.map((n) => ({ value: n.MaNV, label: `${n.HoTen} – ${roleLabel(n.ChucVu)}${s.nguoiNhanGoiY.includes(n.MaNV) ? ' (trực ca sau)' : ''}` }))}
            />
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <tbody>
                <tr>
                  <td style={{ padding: '8px 0' }}>Tiền mặt theo hệ thống</td>
                  <td className="text-right"><strong>{formatMoney(s.tienMatHeThong)}</strong></td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0' }}>Tiền thực đếm *</td>
                  <td style={{ width: 200 }}>
                    <Input type="number" min={0} value={form.tienMatThucDem} onChange={set('tienMatThucDem')} error={errors.tienMatThucDem} />
                  </td>
                </tr>
                <tr>
                  <td style={{ padding: '8px 0' }}>Chênh lệch</td>
                  <td className="text-right">
                    <strong style={{ color: diff == null ? '#64748B' : diff === 0 ? '#16A34A' : '#DC2626' }}>{diff == null ? '—' : formatMoney(diff)}</strong>
                  </td>
                </tr>
              </tbody>
            </table>
            <Input label="Nội dung bàn giao" required multiline rows={4} value={form.noiDung} onChange={set('noiDung')} error={errors.noiDung} placeholder="Chìa khóa, đồ khách gửi, việc cần làm tiếp…" />
            {diff !== null && diff !== 0 && (
              <Input label="Giải trình chênh lệch" required multiline rows={2} value={form.giaiTrinh} onChange={set('giaiTrinh')} error={errors.giaiTrinh} />
            )}
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button size="lg" disabled={saving} onClick={submit}>Gửi bàn giao</Button>
            </div>
          </div>
        </Card>
        <SummaryCard s={s} />
      </div>
    </>
  );
}

function ReceiveTab({ onChanged }) {
  const [rows, setRows] = useState(null);
  const [reporting, setReporting] = useState(null);
  const [note, setNote] = useState('');

  const load = useCallback(() => {
    handoverApi
      .pending()
      .then(({ data }) => setRows(data.data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setRows([]);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function accept(gc) {
    try {
      await handoverApi.accept(gc.MaGC);
      toast.success('Đã xác nhận nhận ca');
      load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function sendReport() {
    if (!note.trim()) {
      toast.error('Mô tả sai lệch');
      return;
    }
    try {
      await handoverApi.report(reporting.MaGC, note.trim());
      toast.success('Đã báo sai lệch');
      setReporting(null);
      load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  if (!rows) return <Skeleton rows={6} />;
  if (!rows.length) return <EmptyState title="Không có biên bản chờ bạn nhận" />;

  return (
    <div className="grid">
      {rows.map((gc) => (
        <div key={gc.MaGC} style={{ display: 'grid', gridTemplateColumns: '7fr 5fr', gap: 24, alignItems: 'start' }}>
          <Card title={`${gc.ca?.TenCa} ${formatDate(gc.Ngay)} – từ ${gc.banGiao?.HoTen}`} extra={<StatusBadge type="handover" status={gc.TrangThai} />}>
            <dl className="kv">
              <dt>Tiền mặt theo hệ thống</dt>
              <dd>{formatMoney(gc.TienMatHeThong)}</dd>
              <dt>Tiền thực đếm</dt>
              <dd>{formatMoney(gc.TienMatThucDem)}</dd>
              <dt>Chênh lệch</dt>
              <dd style={{ color: gc.ChenhLech ? '#DC2626' : '#16A34A' }}>{formatMoney(gc.ChenhLech)}</dd>
              <dt>Nội dung</dt>
              <dd style={{ whiteSpace: 'pre-wrap' }}>{gc.NoiDung}</dd>
              {gc.GiaiTrinh && (
                <>
                  <dt>Giải trình</dt>
                  <dd>{gc.GiaiTrinh}</dd>
                </>
              )}
              <dt>Gửi lúc</dt>
              <dd>{formatDateTime(gc.ThoiGianGui)}</dd>
            </dl>
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}>
              <Button variant="danger" onClick={() => { setReporting(gc); setNote(''); }}>Báo sai lệch</Button>
              <Button onClick={() => accept(gc)}>Xác nhận nhận ca</Button>
            </div>
          </Card>
          <SummaryCard s={gc.TomTat} />
        </div>
      ))}
      <Modal
        open={Boolean(reporting)}
        title="Báo sai lệch biên bản"
        width={440}
        onClose={() => setReporting(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReporting(null)}>Hủy</Button>
            <Button variant="danger" onClick={sendReport}>Gửi</Button>
          </>
        }
      >
        <Input label="Mô tả sai lệch" required multiline rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Đếm lại thiếu 50.000 đ…" />
      </Modal>
    </div>
  );
}

function HistoryTab() {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    handoverApi.list().then(({ data }) => setRows(data.data)).catch((err) => {
      toast.error(getErrorMessage(err));
      setRows([]);
    });
  }, []);
  return (
    <Card>
      <Table
        rowKey="MaGC"
        data={rows || []}
        loading={!rows}
        emptyText="Chưa có biên bản trong 7 ngày"
        columns={[
          { key: 'Ngay', title: 'Ngày', render: (r) => formatDate(r.Ngay) },
          { key: 'ca', title: 'Ca', render: (r) => r.ca?.TenCa },
          { key: 'bg', title: 'Bàn giao', render: (r) => r.banGiao?.HoTen },
          { key: 'nh', title: 'Nhận', render: (r) => r.nhan?.HoTen },
          { key: 'ht', title: 'Tiền hệ thống', align: 'right', render: (r) => formatMoney(r.TienMatHeThong) },
          { key: 'td', title: 'Thực đếm', align: 'right', render: (r) => formatMoney(r.TienMatThucDem) },
          { key: 'cl', title: 'Chênh lệch', align: 'right', render: (r) => <span style={{ color: r.ChenhLech ? '#DC2626' : undefined }}>{formatMoney(r.ChenhLech)}</span> },
          { key: 'tt', title: 'Trạng thái', render: (r) => <StatusBadge type="handover" status={r.TrangThai} /> },
        ]}
      />
    </Card>
  );
}

export default function MH21HandoverPage() {
  const [tab, setTab] = useState('give');
  const [pendingCount, setPendingCount] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const refreshCount = useCallback(() => {
    handoverApi.pending().then(({ data }) => setPendingCount(data.data.length)).catch(() => {});
  }, []);

  useEffect(() => {
    refreshCount();
  }, [refreshCount]);

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Giao nhận ca</span>
        </div>
        <h1 className="pg-title">Giao nhận ca</h1>
      </div>
      <div className="tabs">
        <button type="button" className={`tab ${tab === 'give' ? 'active' : ''}`} onClick={() => setTab('give')}>Bàn giao ca</button>
        <button type="button" className={`tab ${tab === 'receive' ? 'active' : ''}`} onClick={() => setTab('receive')}>
          Nhận ca{pendingCount ? <span className="count">{pendingCount}</span> : null}
        </button>
        <button type="button" className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>Lịch sử 7 ngày</button>
      </div>
      {tab === 'give' && <HandoverForm key={reloadKey} onSent={() => { setReloadKey((k) => k + 1); setTab('history'); }} />}
      {tab === 'receive' && <ReceiveTab onChanged={refreshCount} />}
      {tab === 'history' && <HistoryTab />}
    </div>
  );
}
