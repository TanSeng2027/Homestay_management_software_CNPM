// MH43 – Duyệt đề xuất vật tư và nhập kho (Quản lý, UC19)
import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Table from '../../components/Table';
import Modal from '../../components/Modal';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import BarChart from '../../components/charts/BarChart';
import { toast } from '../../components/Toast';
import supplyApi from '../../services/supplyApi';
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import getErrorMessage from '../../utils/getErrorMessage';
import '../../styles/pages.css';

const EMPTY_LINE = { maVT: '', soLuong: '', donGia: '' };

export default function MH43SupplyApprovalPage() {
  const [stats, setStats] = useState({});
  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState(null);
  const [status, setStatus] = useState('CHO_DUYET');
  const [top, setTop] = useState([]);
  const [rejecting, setRejecting] = useState(null);
  const [approving, setApproving] = useState(null); // đề xuất đang duyệt: cần nhập nhà cung cấp
  const [supplier, setSupplier] = useState('');
  const [note, setNote] = useState('');
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receipt, setReceipt] = useState({ nhaCungCap: '', lines: [EMPTY_LINE] });

  const loadAll = useCallback(() => {
    supplyApi.list().then(({ data }) => {
      setItems(data.data);
      setStats(data.meta.thongKe);
    }).catch((err) => toast.error(getErrorMessage(err)));
    supplyApi.topExports().then(({ data }) => setTop(data.data)).catch(() => {});
  }, []);

  const loadRequests = useCallback(() => {
    setRequests(null);
    supplyApi
      .requests(status ? { trangThai: status } : {})
      .then(({ data }) => setRequests(data.data))
      .catch((err) => {
        toast.error(getErrorMessage(err));
        setRequests([]);
      });
  }, [status]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function approve() {
    const r = approving;
    if (supplier.trim().length < 2) {
      toast.error('Nhập nhà cung cấp');
      return;
    }
    try {
      await supplyApi.approveRequest(r.MaYC, '', supplier.trim());
      toast.success(`Đã duyệt, nhập kho ${r.soLuongDeXuat ?? ''} ${r.donVi || ''} ${r.tenVT || ''}`.replace(/\s+/g, ' ').trim());
      setApproving(null);
      loadRequests();
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function reject() {
    if (!note.trim()) {
      toast.error('Nhập lý do từ chối');
      return;
    }
    try {
      await supplyApi.rejectRequest(rejecting.MaYC, note.trim());
      toast.success('Đã từ chối đề xuất');
      setRejecting(null);
      loadRequests();
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const setLine = (i, name, value) =>
    setReceipt((r) => ({
      ...r,
      lines: r.lines.map((l, j) => {
        if (j !== i) return l;
        const next = { ...l, [name]: value };
        if (name === 'maVT' && !l.donGia) next.donGia = String(items.find((x) => x.MaVT === value)?.DonGia || '');
        return next;
      }),
    }));
  const receiptTotal = receipt.lines.reduce((s, l) => s + (Number(l.soLuong) || 0) * (Number(l.donGia) || 0), 0);

  async function saveReceipt() {
    const lines = receipt.lines.filter((l) => l.maVT && Number(l.soLuong) > 0).map((l) => ({ maVT: l.maVT, soLuong: Number(l.soLuong), donGia: Number(l.donGia) || 0 }));
    if (receipt.nhaCungCap.trim().length < 2) {
      toast.error('Nhập nhà cung cấp');
      return;
    }
    if (!lines.length) {
      toast.error('Thêm ít nhất 1 dòng vật tư');
      return;
    }
    try {
      const { data } = await supplyApi.importStock({ nhaCungCap: receipt.nhaCungCap.trim(), items: lines });
      toast.success(`Đã lưu phiếu nhập ${data.data.maPhieu}`);
      setReceiptOpen(false);
      setReceipt({ nhaCungCap: '', lines: [EMPTY_LINE] });
      loadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Kho vật tư</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">Duyệt đề xuất vật tư và nhập kho</h1>
          <Button onClick={() => setReceiptOpen(true)}>+ Phiếu nhập kho</Button>
        </div>
      </div>

      <div className="grid cols-4">
        <StatCard label="Giá trị tồn kho" value={formatMoney(stats.giaTriTon)} />
        <StatCard label="Mặt hàng dưới ngưỡng" value={stats.duoiNguong ?? 0} tone={stats.duoiNguong ? 'danger' : 'default'} />
        <StatCard label="Đề xuất chờ duyệt" value={stats.choDuyet ?? 0} tone={stats.choDuyet ? 'warning' : 'default'} />
        <StatCard label="Xuất trong tháng" value={stats.xuatTrongThang ?? 0} unit="món" />
      </div>

      <div className="split-8-4">
        <Card
          title="Đề xuất bổ sung"
          extra={
            <div className="row" style={{ gap: 6 }}>
              {[['CHO_DUYET', 'Chờ duyệt'], ['DA_DUYET', 'Đã duyệt'], ['TU_CHOI', 'Từ chối'], ['', 'Tất cả']].map(([v, l]) => (
                <button key={l} type="button" className={`chip ${status === v ? 'active' : ''}`} onClick={() => setStatus(v)}>{l}</button>
              ))}
            </div>
          }
        >
          <Table
            rowKey="MaYC"
            data={requests || []}
            loading={!requests}
            emptyText="Không có đề xuất"
            columns={[
              { key: 'MaYC', title: 'Mã', render: (r) => `YC${r.MaYC}` },
              { key: 'nguoi', title: 'Người đề xuất', render: (r) => r.nguoiDeXuatTen || `#${r.NguoiDeXuat}` },
              { key: 'vt', title: 'Vật tư', render: (r) => r.tenVT },
              { key: 'ton', title: 'Tồn hiện tại', align: 'right', render: (r) => r.tonHienTai },
              { key: 'sl', title: 'SL đề xuất', align: 'right', render: (r) => (r.soLuongDeXuat == null ? '—' : `${r.soLuongDeXuat} ${r.donVi || ''}`) },
              { key: 'lyDo', title: 'Lý do', render: (r) => r.DuLieu?.lyDoGoc || r.LyDo },
              { key: 'ngay', title: 'Ngày', render: (r) => formatDate(String(r.NgayTao).slice(0, 10)) },
              { key: 'tt', title: 'Trạng thái', render: (r) => <StatusBadge type="approval" status={r.TrangThai} /> },
              {
                key: 'act',
                title: '',
                render: (r) =>
                  r.TrangThai === 'CHO_DUYET' && (
                    <div className="row" style={{ gap: 4 }}>
                      <Button size="sm" onClick={() => { setApproving(r); setSupplier(''); }}>Duyệt</Button>
                      <Button size="sm" variant="ghost" onClick={() => { setRejecting(r); setNote(''); }}>Từ chối</Button>
                    </div>
                  ),
              },
            ]}
          />
        </Card>
        <Card title="Top 5 vật tư xuất nhiều nhất tháng">
          {top.length ? <BarChart data={top} height={240} horizontal /> : <p className="muted">Chưa xuất vật tư trong tháng.</p>}
        </Card>
      </div>

      <Modal
        open={Boolean(approving)}
        title={`Duyệt đề xuất YC${approving?.MaYC || ''}`}
        width={440}
        onClose={() => setApproving(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setApproving(null)}>Hủy</Button>
            <Button onClick={approve}>Duyệt và nhập kho</Button>
          </>
        }
      >
        <p className="muted" style={{ marginTop: 0 }}>
          Nhập kho {approving?.soLuongDeXuat} {approving?.donVi} {approving?.tenVT}.
        </p>
        <Input label="Nhà cung cấp" required placeholder="VD: Cửa hàng Đồ vải Thanh Bình" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
      </Modal>

      <Modal
        open={Boolean(rejecting)}
        title={`Từ chối đề xuất YC${rejecting?.MaYC || ''}`}
        width={440}
        onClose={() => setRejecting(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejecting(null)}>Hủy</Button>
            <Button variant="danger" onClick={reject}>Từ chối</Button>
          </>
        }
      >
        <Input label="Lý do" required multiline rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </Modal>

      <Modal
        open={receiptOpen}
        variant="drawer"
        width={600}
        title="Phiếu nhập kho"
        onClose={() => setReceiptOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReceiptOpen(false)}>Hủy</Button>
            <Button onClick={saveReceipt}>Lưu phiếu nhập</Button>
          </>
        }
      >
        <div className="grid">
          <Input label="Nhà cung cấp" required placeholder="VD: Cửa hàng Đồ vải Thanh Bình" value={receipt.nhaCungCap} onChange={(e) => setReceipt((r) => ({ ...r, nhaCungCap: e.target.value }))} />
          {receipt.lines.map((l, i) => (
            <div key={i} className="row" style={{ alignItems: 'flex-end' }}>
              <div style={{ flex: 2 }}>
                <Select label={i === 0 ? 'Vật tư' : undefined} value={l.maVT} placeholder="Chọn vật tư" onChange={(e) => setLine(i, 'maVT', e.target.value)} options={items.map((x) => ({ value: x.MaVT, label: `${x.MaVT} – ${x.TenVT}` }))} />
              </div>
              <div style={{ width: 90 }}>
                <Input label={i === 0 ? 'SL' : undefined} type="number" min={1} value={l.soLuong} onChange={(e) => setLine(i, 'soLuong', e.target.value)} />
              </div>
              <div style={{ width: 120 }}>
                <Input label={i === 0 ? 'Đơn giá' : undefined} type="number" min={0} value={l.donGia} onChange={(e) => setLine(i, 'donGia', e.target.value)} />
              </div>
              <div style={{ width: 110, textAlign: 'right', paddingBottom: 8 }}>{formatMoney((Number(l.soLuong) || 0) * (Number(l.donGia) || 0))}</div>
            </div>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setReceipt((r) => ({ ...r, lines: [...r.lines, EMPTY_LINE] }))}>+ Thêm dòng</Button>
          <div className="row-between" style={{ borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
            <strong>Tổng tiền</strong>
            <strong className="money">{formatMoney(receiptTotal)}</strong>
          </div>
        </div>
      </Modal>
    </div>
  );
}
