// Bản xem trước hóa đơn dạng trang A4 (MH17E thu nhỏ, MH24 đầy đủ). Dữ liệu từ GET /invoices/:id.
import formatMoney from '../../utils/formatMoney';
import formatDate from '../../utils/formatDate';
import formatDateTime from '../../utils/formatDateTime';
import { addDays } from '../../utils/dateOnly';

const METHOD_LABELS = { TIEN_MAT: 'Tiền mặt', CHUYEN_KHOAN: 'Chuyển khoản', VI_DIEN_TU: 'Ví điện tử' };

export default function InvoicePaper({ invoice, scale = 1 }) {
  if (!invoice) return null;
  const homestay = invoice.hoSo?.phong?.homestay || {};
  const khach = invoice.datPhong?.khachHang || {};
  // Trả sớm: ngày ra theo số đêm tính tiền, không theo ngày trả dự kiến của đơn
  const soDem = invoice.hoSo?.SoDemTinhTien || invoice.datPhong?.SoDem;
  const ngayRa = invoice.datPhong?.NgayNhan && soDem ? addDays(invoice.datPhong.NgayNhan, soDem) : invoice.datPhong?.NgayTra;
  const methods = [...new Set((invoice.giaoDichs || []).filter((g) => g.MaLoaiGD !== 'THU_COC').map((g) => METHOD_LABELS[g.MaPT]))];
  const cell = { padding: '6px 4px', borderBottom: '1px solid #F1F5F9' };

  return (
    <div
      style={{
        width: 595,
        minHeight: 842,
        padding: 40,
        background: '#fff',
        boxShadow: '0 1px 3px rgba(15,23,42,.12), 0 8px 24px rgba(15,23,42,.06)',
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left',
        fontSize: 12,
        color: '#0F172A',
      }}
    >
      <div style={{ color: '#0F766E', fontSize: 20, fontWeight: 700 }}>{homestay.TenHomestay || 'Homestay Góc Nhỏ'}</div>
      <div style={{ color: '#64748B' }}>{homestay.DiaChi}{homestay.Hotline ? ` · Hotline ${homestay.Hotline}` : ''}</div>
      <h2 style={{ textAlign: 'center', margin: '24px 0 4px', fontSize: 18 }}>HÓA ĐƠN THANH TOÁN – {invoice.MaHD}</h2>
      <div style={{ textAlign: 'center', color: '#64748B' }}>
        Ngày lập {formatDateTime(invoice.NgayLap)}
        {invoice.NgayThanhToan ? ` · Thanh toán ${formatDateTime(invoice.NgayThanhToan)}` : ''}
      </div>
      <div style={{ margin: '20px 0' }}>
        <div>Khách hàng: <strong>{khach.HoTen}</strong> · {khach.SoDienThoai}</div>
        <div>
          Phòng {invoice.hoSo?.phong?.SoPhong} · Đơn {invoice.MaDP} · {formatDate(invoice.datPhong?.NgayNhan)} – {formatDate(ngayRa)} ({soDem} đêm)
        </div>
        {invoice.TenCongTy && <div>Đơn vị: {invoice.TenCongTy} · MST {invoice.MaSoThue} · {invoice.DiaChiXuatHD}</div>}
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ textAlign: 'left', borderBottom: '1px solid #E2E8F0' }}>
            <th style={cell}>STT</th>
            <th style={cell}>Khoản mục</th>
            <th style={cell}>SL</th>
            <th style={{ ...cell, textAlign: 'right' }}>Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {(invoice.chiTiets || []).map((c) => (
            <tr key={c.MaCTHD}>
              <td style={cell}>{c.STT}</td>
              <td style={cell}>{c.TenKhoan}</td>
              <td style={cell}>{c.SoLuong} {c.DonVi}</td>
              <td style={{ ...cell, textAlign: 'right' }}>{formatMoney(c.ThanhTien)}</td>
            </tr>
          ))}
          {invoice.GiamGia > 0 && (
            <tr>
              <td style={cell} />
              <td style={cell}>Giảm giá{invoice.LyDoGiamGia ? ` (${invoice.LyDoGiamGia})` : ''}</td>
              <td style={cell} />
              <td style={{ ...cell, textAlign: 'right' }}>−{formatMoney(invoice.GiamGia)}</td>
            </tr>
          )}
          <tr>
            <td style={cell} />
            <td style={cell}>Trừ tiền cọc</td>
            <td style={cell} />
            <td style={{ ...cell, textAlign: 'right' }}>−{formatMoney(invoice.TienCocTru)}</td>
          </tr>
        </tbody>
      </table>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, fontSize: 16, fontWeight: 700 }}>
        <span>{invoice.ThucThu >= 0 ? 'Tổng thực thu' : 'Hoàn lại khách'}</span>
        <span style={{ color: '#D97706' }}>{formatMoney(Math.abs(invoice.ThucThu))}</span>
      </div>
      <div style={{ marginTop: 16 }}>Phương thức: {methods.join(', ') || '—'}</div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 48, textAlign: 'center' }}>
        <div>
          <strong>Lễ tân</strong>
          <div style={{ color: '#64748B' }}>(Ký và ghi rõ họ tên)</div>
        </div>
      </div>
    </div>
  );
}
