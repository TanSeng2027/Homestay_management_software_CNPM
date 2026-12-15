// MH20 – Vật tư và đồ vải (Nhân viên, UC19)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Table from '../../components/Table';
import Pagination from '../../components/Pagination';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { toast } from '../../components/Toast';
import supplyApi from '../../services/supplyApi';
import roomApi from '../../services/roomApi';
import formatDateTime from '../../utils/formatDateTime';
import getErrorMessage from '../../utils/getErrorMessage';
import useAuth from '../../hooks/useAuth';
import { CN, ACTION } from '../../constants/permissions';
import '../../styles/pages.css';

function StockBar({ ton, nguong }) {
  const max = Math.max(nguong * 2, ton, 1);
  const low = ton < nguong;
  return (
    <div style={{ width: 120, height: 8, background: '#F1F5F9', borderRadius: 4, position: 'relative' }}>
      <div style={{ width: `${Math.min(100, (ton / max) * 100)}%`, height: '100%', borderRadius: 4, background: low ? '#DC2626' : '#16A34A' }} />
      <div style={{ position: 'absolute', left: `${(nguong / max) * 100}%`, top: -2, width: 2, height: 12, background: '#64748B' }} title={`Ngưỡng ${nguong}`} />
    </div>
  );
}

/** Danh sách dòng { maVT, soLuong } nhập nhanh */
function LineEditor({ lines, setLines, items, showStock }) {
  return (
    <div className="grid" style={{ gap: 8 }}>
      {lines.map((l, i) => {
        const item = items.find((x) => x.MaVT === l.maVT);
        const over = showStock && item && Number(l.soLuong) > item.soLuongTon;
        return (
          <div key={i} className="row" style={{ alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <Select
                value={l.maVT}
                placeholder="Chọn vật tư"
                onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, maVT: e.target.value } : x)))}
                options={items.map((x) => ({ value: x.MaVT, label: `${x.MaVT} – ${x.TenVT}${showStock ? ` (còn ${x.soLuongTon})` : ''}` }))}
              />
            </div>
            <div style={{ width: 110 }}>
              <Input
                type="number"
                min={1}
                value={l.soLuong}
                onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, soLuong: e.target.value } : x)))}
                error={over ? `Số lượng xuất vượt tồn kho (còn ${item.soLuongTon})` : ''}
              />
            </div>
            <Button size="sm" variant="ghost" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>×</Button>
          </div>
        );
      })}
      <Button size="sm" variant="ghost" onClick={() => setLines((ls) => [...ls, { maVT: '', soLuong: '1' }])}>+ Thêm dòng</Button>
    </div>
  );
}

export default function MH20SupplyPage() {
  const { can } = useAuth();
  // Xuất cho phòng, đề xuất cần quyền thêm vật tư; nhập kho (mua hàng) chỉ người duyệt vật tư (quản trị viên)
  const canWrite = can(CN.VAT_TU, ACTION.THEM);
  const canImport = can(CN.VAT_TU, ACTION.DUYET);
  // Người duyệt đề xuất (quản trị viên) tự nhập kho luôn, không cần gửi đề xuất cho chính mình
  const canPropose = canWrite && !can(CN.VAT_TU, ACTION.DUYET);
  const [tab, setTab] = useState('stock');
  const [reloadKey, setReloadKey] = useState(0); // tăng sau mỗi lần lưu để tab đang mở tải lại
  const [types, setTypes] = useState([]);
  const [loai, setLoai] = useState('');
  const [stock, setStock] = useState({ rows: null, thongKe: {} });
  const [moves, setMoves] = useState({ rows: [], total: 0 });
  const [movePage, setMovePage] = useState(1);
  const [mine, setMine] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [dialog, setDialog] = useState(null); // 'import' | 'export' | 'request'
  const [lines, setLines] = useState([]);
  const [extra, setExtra] = useState({ maPhong: '', nhaCungCap: '', maVT: '', soLuong: '', lyDo: '' });
  const [saving, setSaving] = useState(false);

  const loadStock = useCallback(() => {
    supplyApi
      .list(loai ? { maLoaiVT: loai } : {})
      .then(({ data }) => setStock({ rows: data.data, thongKe: data.meta.thongKe }))
      .catch((err) => toast.error(getErrorMessage(err)));
  }, [loai]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  useEffect(() => {
    supplyApi.types().then(({ data }) => setTypes(data.data)).catch(() => {});
    roomApi.list().then(({ data }) => setRooms(data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === 'history') {
      supplyApi.movements({ page: movePage, pageSize: 20 }).then(({ data }) => setMoves({ rows: data.data, total: data.meta.total })).catch((err) => toast.error(getErrorMessage(err)));
    }
    if (tab === 'mine') {
      setMine(null);
      supplyApi.requests({ chiCuaToi: true }).then(({ data }) => setMine(data.data)).catch((err) => toast.error(getErrorMessage(err)));
    }
  }, [tab, movePage, reloadKey]);

  function open(kind, preset) {
    setDialog(kind);
    setLines([{ maVT: preset || '', soLuong: '1' }]);
    setExtra({ maPhong: '', nhaCungCap: '', maVT: preset || '', soLuong: '', lyDo: '' });
  }

  async function submit() {
    const items = lines.filter((l) => l.maVT && Number(l.soLuong) > 0).map((l) => ({ maVT: l.maVT, soLuong: Number(l.soLuong) }));
    setSaving(true);
    try {
      if (dialog === 'import') {
        if (extra.nhaCungCap.trim().length < 2) throw new Error('Nhập nhà cung cấp');
        if (!items.length) throw new Error('Thêm ít nhất 1 dòng vật tư');
        const { data } = await supplyApi.importStock({ nhaCungCap: extra.nhaCungCap.trim(), items });
        toast.success(`Đã nhập kho – phiếu ${data.data.maPhieu}`);
      } else if (dialog === 'export') {
        if (!extra.maPhong) throw new Error('Chọn phòng');
        if (!items.length) throw new Error('Thêm ít nhất 1 dòng vật tư');
        const { data } = await supplyApi.exportStock({ maPhong: Number(extra.maPhong), items });
        toast.success(`Đã xuất cho phòng ${data.data.phong} – phiếu ${data.data.maPhieu}`);
      } else {
        if (!extra.maVT || !(Number(extra.soLuong) > 0) || extra.lyDo.trim().length < 3) throw new Error('Chọn vật tư, số lượng và nhập lý do');
        await supplyApi.createRequest({ maVT: extra.maVT, soLuong: Number(extra.soLuong), lyDo: extra.lyDo.trim() });
        toast.success('Đã gửi đề xuất cho chủ homestay');
      }
      setDialog(null);
      loadStock();
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.response ? getErrorMessage(err) : err.message);
    } finally {
      setSaving(false);
    }
  }

  const items = stock.rows || [];
  const t = stock.thongKe;
  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Vật tư &amp; đồ vải</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Vật tư và đồ vải</h1>
          {canWrite && (
            <div className="pg-actions">
              {canImport && <Button variant="secondary" onClick={() => open('import')}>Nhập kho</Button>}
              <Button variant="secondary" onClick={() => open('export')}>Xuất cho phòng</Button>
              {canPropose && <Button onClick={() => open('request')}>Đề xuất bổ sung</Button>}
            </div>
          )}
        </div>
      </div>

      <div className="tabs">
        {[['stock', 'Tồn kho'], ['history', 'Lịch sử nhập – xuất'], canPropose && ['mine', 'Đề xuất của tôi']].filter(Boolean).map(([v, l]) => (
          <button key={v} type="button" className={`tab ${tab === v ? 'active' : ''}`} onClick={() => setTab(v)}>{l}</button>
        ))}
      </div>

      {tab === 'stock' && (
        <>
          <div className="grid cols-3">
            <StatCard label="Tổng mặt hàng" value={t.tongMatHang ?? 0} />
            <StatCard label="Dưới ngưỡng" value={t.duoiNguong ?? 0} tone={t.duoiNguong ? 'danger' : 'default'} />
            <StatCard label="Đang chờ duyệt bổ sung" value={t.choDuyet ?? 0} />
          </div>
          <Card>
            <div className="row" style={{ marginBottom: 12 }}>
              <button type="button" className={`chip ${loai === '' ? 'active' : ''}`} onClick={() => setLoai('')}>Tất cả</button>
              {types.map((x) => (
                <button key={x.MaLoaiVT} type="button" className={`chip ${loai === x.MaLoaiVT ? 'active' : ''}`} onClick={() => setLoai(x.MaLoaiVT)}>{x.TenLoaiVT}</button>
              ))}
            </div>
            <Table
              rowKey="MaVT"
              data={items}
              loading={!stock.rows}
              emptyText="Chưa có vật tư"
              columns={[
                { key: 'MaVT', title: 'Mã VT' },
                { key: 'TenVT', title: 'Tên' },
                { key: 'loai', title: 'Loại', render: (r) => r.loai?.TenLoaiVT },
                { key: 'DonViTinh', title: 'Đơn vị' },
                { key: 'soLuongTon', title: 'Tồn kho', align: 'right' },
                { key: 'NguongToiThieu', title: 'Ngưỡng tối thiểu', align: 'right' },
                { key: 'bar', title: 'Mức tồn', render: (r) => <StockBar ton={r.soLuongTon} nguong={r.NguongToiThieu} /> },
                { key: 'tt', title: 'Trạng thái', render: (r) => <StatusBadge type="supply" status={r.duoiNguong ? 'DUOI_NGUONG' : 'DU'} /> },
                { key: 'act', title: '', render: (r) => canPropose && r.duoiNguong && <Button size="sm" variant="ghost" onClick={() => open('request', r.MaVT)}>Đề xuất</Button> },
              ]}
            />
          </Card>
        </>
      )}

      {tab === 'history' && (
        <Card>
          <Table
            rowKey="MaGDVT"
            data={moves.rows}
            emptyText="Chưa có giao dịch kho"
            columns={[
              { key: 'ThoiGian', title: 'Thời gian', render: (r) => formatDateTime(r.ThoiGian) },
              { key: 'Loai', title: 'Loại', render: (r) => <StatusBadge type="supplyMove" status={r.Loai} /> },
              { key: 'vt', title: 'Vật tư', render: (r) => `${r.MaVT} – ${r.vatTu?.TenVT}` },
              { key: 'SoLuong', title: 'SL', align: 'right', render: (r) => `${r.SoLuong} ${r.vatTu?.DonViTinh || ''}` },
              { key: 'doiTac', title: 'Phòng / Nhà cung cấp', render: (r) => (r.Loai === 'NHAP' ? r.NhaCungCap || '—' : r.phong?.SoPhong || '—') },
              { key: 'MaPhieu', title: 'Phiếu' },
              { key: 'NguoiThucHien', title: 'Người thực hiện', render: (r) => r.tenNguoiThucHien || r.NguoiThucHien || '—' },
            ]}
          />
          <div style={{ marginTop: 16 }}>
            <Pagination page={movePage} pageSize={20} total={moves.total} onChange={setMovePage} />
          </div>
        </Card>
      )}

      {tab === 'mine' && (
        <Card>
          <Table
            rowKey="MaYC"
            data={mine || []}
            loading={!mine}
            emptyText="Bạn chưa gửi đề xuất nào"
            columns={[
              { key: 'NgayTao', title: 'Ngày gửi', render: (r) => formatDateTime(r.NgayTao) },
              { key: 'vt', title: 'Vật tư', render: (r) => r.tenVT },
              { key: 'sl', title: 'Số lượng', align: 'right', render: (r) => (r.soLuongDeXuat == null ? '—' : `${r.soLuongDeXuat} ${r.donVi || ''}`) },
              { key: 'lyDo', title: 'Lý do', render: (r) => r.DuLieu?.lyDoGoc || r.LyDo },
              { key: 'tt', title: 'Trạng thái', render: (r) => <StatusBadge type="approval" status={r.TrangThai} /> },
              { key: 'yk', title: 'Ý kiến chủ homestay', render: (r) => r.YKien || '—' },
            ]}
          />
        </Card>
      )}

      <Modal
        open={Boolean(dialog)}
        width={560}
        title={{ import: 'Nhập kho', export: 'Xuất cho phòng', request: 'Đề xuất bổ sung' }[dialog] || ''}
        onClose={() => setDialog(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>Hủy</Button>
            <Button onClick={submit} disabled={saving}>{dialog === 'request' ? 'Gửi đề xuất' : 'Lưu'}</Button>
          </>
        }
      >
        {dialog === 'request' ? (
          <div className="grid">
            <Select label="Vật tư" required value={extra.maVT} placeholder="Chọn vật tư" onChange={(e) => setExtra((x) => ({ ...x, maVT: e.target.value }))} options={items.map((x) => ({ value: x.MaVT, label: `${x.TenVT} (còn ${x.soLuongTon} ${x.DonViTinh})` }))} />
            <Input label="Số lượng đề xuất" required type="number" min={1} value={extra.soLuong} onChange={(e) => setExtra((x) => ({ ...x, soLuong: e.target.value }))} />
            <Input label="Lý do" required multiline rows={2} value={extra.lyDo} onChange={(e) => setExtra((x) => ({ ...x, lyDo: e.target.value }))} placeholder="Sắp hết, cuối tuần kín phòng" />
          </div>
        ) : (
          <div className="grid">
            {dialog === 'export' && (
              <Select label="Phòng" required value={extra.maPhong} placeholder="Chọn phòng" onChange={(e) => setExtra((x) => ({ ...x, maPhong: e.target.value }))} options={rooms.map((r) => ({ value: String(r.MaPhong), label: r.homestay ? `${r.SoPhong} – ${r.homestay.TenHomestay}` : r.SoPhong }))} />
            )}
            {dialog === 'import' && <Input label="Nhà cung cấp" required placeholder="VD: Cửa hàng Đồ vải Thanh Bình" value={extra.nhaCungCap} onChange={(e) => setExtra((x) => ({ ...x, nhaCungCap: e.target.value }))} />}
            <LineEditor lines={lines} setLines={setLines} items={items} showStock={dialog === 'export'} />
          </div>
        )}
      </Modal>
    </div>
  );
}
