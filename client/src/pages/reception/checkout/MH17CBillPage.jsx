// MH17C – Bảng kê chi phí, hóa đơn tạm (UC16, bước 3). Đường dẫn: /le-tan/tra-phong/:maHoSo/bang-ke
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../../../components/Button';
import Card from '../../../components/Card';
import Input from '../../../components/Input';
import Select from '../../../components/Select';
import Modal from '../../../components/Modal';
import Skeleton from '../../../components/Skeleton';
import { toast } from '../../../components/Toast';
import checkoutApi from '../../../services/checkoutApi';
import stayApi from '../../../services/stayApi';
import { openInvoicePdf } from '../../../services/invoiceApi';
import formatMoney from '../../../utils/formatMoney';
import formatDate from '../../../utils/formatDate';
import getErrorMessage from '../../../utils/getErrorMessage';
import { PATHS, toPath } from '../../../constants/paths';
import CheckoutProgress from './CheckoutProgress';
import { CompensationRejectedNotice, UndoCheckoutDialog } from './MH17FExceptionDialogs';
import '../../../styles/pages.css';

const DISCOUNT_REASONS = ['Khách quen', 'Khuyến mãi theo chương trình', 'Bù trải nghiệm chưa tốt', 'Khác'].map((v) => ({ value: v, label: v }));
const COMP_LABELS = { DA_DUYET: 'Đã duyệt', CHO_DUYET: 'Chờ duyệt', TU_CHOI: 'Bị từ chối' };
const COMP_COLORS = { DA_DUYET: '#16A34A', CHO_DUYET: '#CA8A04', TU_CHOI: '#DC2626' };

/** Sửa/hủy từng lần ghi của một dịch vụ (dòng bảng kê gom nhiều lần ghi). */
function ServiceLinesModal({ maHoSo, maDV, onClose, onChanged }) {
  const [usages, setUsages] = useState([]);

  const load = useCallback(() => {
    stayApi.get(maHoSo).then(({ data }) => setUsages(data.data.dichVus.filter((d) => d.MaDV === maDV))).catch(() => {});
  }, [maHoSo, maDV]);

  useEffect(() => {
    if (maDV) load();
  }, [maDV, load]);

  async function update(maSD, soLuong) {
    try {
      await stayApi.updateUsage(maSD, { soLuong });
      load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function cancel(maSD) {
    try {
      await stayApi.cancelUsage(maSD);
      load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <Modal open={Boolean(maDV)} title="Sửa dịch vụ" width={520} onClose={onClose} footer={<Button onClick={onClose}>Xong</Button>}>
      {usages.length === 0 ? (
        <p className="muted">Không còn dòng nào.</p>
      ) : (
        usages.map((u) => (
          <div key={u.MaSD} className="row-between" style={{ padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
            <span>{u.dichVu?.TenDV} · {formatDate(String(u.ThoiGian).slice(0, 10))}</span>
            <span className="row" style={{ gap: 6 }}>
              <Button size="sm" variant="secondary" disabled={u.SoLuong <= 1} onClick={() => update(u.MaSD, u.SoLuong - 1)}>−</Button>
              <span>{u.SoLuong}</span>
              <Button size="sm" variant="secondary" onClick={() => update(u.MaSD, u.SoLuong + 1)}>+</Button>
              <Button size="sm" variant="ghost" onClick={() => cancel(u.MaSD)}>Xóa</Button>
            </span>
          </div>
        ))
      )}
    </Modal>
  );
}

export default function MH17CBillPage() {
  const { maHoSo } = useParams();
  const navigate = useNavigate();
  const [bill, setBill] = useState(null);
  const [giamGia, setGiamGia] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [info, setInfo] = useState({ ghiChu: '', tenCongTy: '', maSoThue: '', diaChi: '' });
  const [editing, setEditing] = useState(null);
  const [undoOpen, setUndoOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

  const load = useCallback(
    (discount) =>
      checkoutApi
        .billPreview(maHoSo, discount)
        .then(({ data }) => {
          setBill(data.data);
          return data.data;
        })
        .catch((err) => toast.error(getErrorMessage(err))),
    [maHoSo],
  );

  // Lần đầu: lấy theo hóa đơn tạm đang có (nếu đã lập) để điền lại giảm giá
  useEffect(() => {
    load().then((b) => {
      if (b?.giamGiaDeXuat) setGiamGia(String(b.giamGiaDeXuat));
    });
  }, [load]);

  // Đổi số giảm thì xem trước lại (chờ người dùng gõ xong)
  useEffect(() => {
    if (giamGia === '') return undefined;
    const timer = setTimeout(() => load(Number(giamGia) || 0), 400);
    return () => clearTimeout(timer);
  }, [giamGia, load]);

  const setI = (name) => (e) => setInfo((f) => ({ ...f, [name]: e.target.value }));

  async function saveInvoice() {
    const e = {};
    if (Number(giamGia) > 0 && !lyDo) e.lyDo = 'Chọn lý do giảm giá';
    if (info.maSoThue && !/^\d{10}(-\d{3})?$/.test(info.maSoThue)) e.maSoThue = 'Mã số thuế gồm 10 số hoặc 10 số kèm -xxx';
    setErrors(e);
    if (Object.keys(e).length) return null;
    setBusy(true);
    try {
      const { data } = await checkoutApi.createInvoice(maHoSo, { giamGia: Number(giamGia) || 0, lyDoGiamGia: lyDo, ...info });
      setBill((b) => ({ ...b, ...data.data, hoaDon: { MaHD: data.data.maHD, MaTT: 'CHO_THANH_TOAN' } }));
      return data.data;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function preview() {
    const saved = await saveInvoice();
    if (saved) await openInvoicePdf(saved.maHD).catch((err) => toast.error(getErrorMessage(err)));
  }

  async function next() {
    const saved = await saveInvoice();
    if (!saved) return;
    if (saved.coKhoanChoDuyet) {
      toast.warning('Đã lưu hóa đơn tạm. Còn khoản chờ chủ homestay duyệt nên chưa thu tiền được.');
      return;
    }
    navigate(toPath(PATHS.CHECK_OUT_PAY, { maHoSo }));
  }

  if (!bill) return <Skeleton rows={12} />;

  const overLimit = bill.giamGiaChoDuyet > 0 || bill.trangThaiGiamGia === 'CHO_DUYET';
  const cell = { padding: '10px 8px', borderBottom: '1px solid #F1F5F9' };
  // Cột số và tiền không xuống dòng (750.000 đ bị bẻ đôi khi màn hình 1280px)
  const num = { ...cell, textAlign: 'right', whiteSpace: 'nowrap' };
  const head = { ...cell, whiteSpace: 'nowrap' };
  let stt = 0;

  return (
    <div className="pg">
      <div>
        <div className="pg-breadcrumb">
          <span>Vận hành lưu trú</span>
          <span>Trả phòng</span>
          <span>{maHoSo}</span>
        </div>
        <div className="pg-head">
          <h1 className="pg-title">
            Bảng kê chi phí – {bill.phong?.SoPhong} – {maHoSo}{' '}
            <span className="chip" style={{ cursor: 'default', fontSize: 13, verticalAlign: 'middle' }}>Hóa đơn tạm</span>
          </h1>
          <div className="pg-actions">
            <Button variant="ghost" onClick={() => setUndoOpen(true)}>Hủy thao tác trả phòng</Button>
            <Button variant="secondary" onClick={() => navigate(toPath(PATHS.CHECK_OUT_STAY, { maHoSo }))}>Quay lại kiểm tra phòng</Button>
          </div>
        </div>
      </div>
      <CheckoutProgress step={2} />

      {bill.tienDenBuChoDuyet > 0 && (
        <div className="alert alert-warning row-between">
          <span>Phí đền bù chưa được duyệt, chưa tính vào tổng. Liên hệ chủ homestay duyệt tại mục Phê duyệt.</span>
          <Button size="sm" variant="secondary" onClick={() => load(giamGia === '' ? undefined : Number(giamGia) || 0)}>Làm mới trạng thái</Button>
        </div>
      )}
      <CompensationRejectedNotice lines={bill.lines} />

      <div className="split-8-4">
        <Card title={`${bill.khach?.HoTen} · ${formatDate(bill.ngayNhan)} – ${formatDate(bill.ngayTra)}`}>
          <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ textAlign: 'left', color: '#64748B' }}>
                <th style={head}>STT</th>
                <th style={{ ...cell, minWidth: 140 }}>Khoản mục</th>
                <th style={head}>Đơn vị</th>
                <th style={num}>Số lượng</th>
                <th style={num}>Đơn giá</th>
                <th style={num}>Thành tiền</th>
                <th style={head}>Ghi chú</th>
                <th style={cell} />
              </tr>
            </thead>
            <tbody>
              {bill.lines.map((l) => {
                const pending = l.loai === 'DEN_BU' && l.trangThai === 'CHO_DUYET';
                const rejected = l.loai === 'DEN_BU' && l.trangThai === 'TU_CHOI';
                stt += 1;
                return (
                  <tr key={`${l.loai}-${l.maDV || l.maLS || 0}-${l.donGia}`} style={{ opacity: pending ? 0.5 : 1, textDecoration: rejected ? 'line-through' : 'none' }}>
                    <td style={cell}>{stt}</td>
                    <td style={cell}>{l.loai === 'TIEN_PHONG' ? `Tiền phòng ${bill.phong?.SoPhong}` : l.ten}</td>
                    <td style={cell}>{l.donVi}</td>
                    <td style={num}>{l.soLuong}</td>
                    <td style={num}>{formatMoney(l.donGia)}</td>
                    <td style={num}>{formatMoney(l.thanhTien)}</td>
                    <td style={cell}>
                      {l.loai === 'TIEN_PHONG' && `${formatDate(bill.ngayNhan).slice(0, 5)}–${formatDate(bill.ngayTra).slice(0, 5)}`}
                      {l.loai === 'DEN_BU' && (
                        <span className="chip" style={{ cursor: 'default', padding: '0 8px', fontSize: 12, color: COMP_COLORS[l.trangThai], borderColor: COMP_COLORS[l.trangThai], textDecoration: 'none' }}>
                          {COMP_LABELS[l.trangThai] || l.trangThai}
                        </span>
                      )}
                    </td>
                    <td style={cell}>
                      {l.loai === 'DICH_VU' && (
                        <Button size="sm" variant="ghost" onClick={() => setEditing(l.maDV)} aria-label="Sửa hoặc xóa">✎</Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>

          <div className="grid cols-2" style={{ marginTop: 24 }}>
            <div className="span-2">
              <Input label="Ghi chú hóa đơn" multiline rows={2} value={info.ghiChu} onChange={setI('ghiChu')} />
            </div>
            <Input label="Tên công ty (xuất hóa đơn)" value={info.tenCongTy} onChange={setI('tenCongTy')} />
            <Input label="Mã số thuế" value={info.maSoThue} onChange={setI('maSoThue')} error={errors.maSoThue} />
            <div className="span-2">
              <Input label="Địa chỉ" value={info.diaChi} onChange={setI('diaChi')} />
            </div>
          </div>
        </Card>

        <Card className="sticky">
          <div className="grid" style={{ gap: 12 }}>
            <div className="row-between">
              <span>Tạm tính</span>
              <strong>{formatMoney(bill.tamTinh)}</strong>
            </div>
            <div className="grid" style={{ gap: 8 }}>
              <Input label="Giảm giá (đồng)" type="number" min={0} value={giamGia} onChange={(e) => setGiamGia(e.target.value)} placeholder="0" />
              <Select label="Lý do giảm giá" value={lyDo} placeholder="Chọn lý do" onChange={(e) => setLyDo(e.target.value)} options={DISCOUNT_REASONS} error={errors.lyDo} />
              {overLimit && (
                <div className="alert alert-warning">Giảm trên {bill.nguongGiamGia}% – cần chủ homestay phê duyệt. Chưa trừ vào tổng cho tới khi được duyệt.</div>
              )}
            </div>
            <div className="row-between">
              <span>Giảm giá</span>
              <span>{bill.giamGia ? `−${formatMoney(bill.giamGia)}` : formatMoney(0)}</span>
            </div>
            <div className="row-between">
              <span>Trừ tiền cọc</span>
              <span>−{formatMoney(bill.truCoc)}</span>
            </div>
            <div className="row-between" style={{ borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
              <strong>{bill.thucThu >= 0 ? 'TỔNG THỰC THU' : 'HOÀN LẠI KHÁCH'}</strong>
              <span className="money-lg" style={{ whiteSpace: 'nowrap' }}>{formatMoney(Math.abs(bill.thucThu))}</span>
            </div>
            <Button variant="secondary" onClick={preview} disabled={busy}>Xem trước hóa đơn</Button>
            <Button size="lg" onClick={next} disabled={busy}>Tiếp tục thanh toán</Button>
          </div>
        </Card>
      </div>

      <ServiceLinesModal maHoSo={maHoSo} maDV={editing} onClose={() => setEditing(null)} onChanged={() => load(giamGia === '' ? undefined : Number(giamGia) || 0)} />
      <UndoCheckoutDialog
        open={undoOpen}
        stay={{ MaHoSo: maHoSo }}
        onClose={() => setUndoOpen(false)}
        onDone={() => navigate(PATHS.CHECK_OUT_LIST)}
      />
    </div>
  );
}
