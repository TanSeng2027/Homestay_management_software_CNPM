// Ba thẻ chọn phương thức thanh toán, dùng cho MH09 (khách nộp cọc) và MH17D (lễ tân thu tiền trả phòng).
// Chủ file: Nhân.
import { BANK_INFO, PAYMENT_METHODS, vietQrUrl } from '../../constants/services';
import formatMoney from '../../utils/formatMoney';

const cardStyle = (active) => ({
  flex: 1,
  padding: 16,
  borderRadius: 8,
  border: `2px solid ${active ? 'var(--color-primary, #0F766E)' : 'var(--color-border, #E2E8F0)'}`,
  background: active ? 'var(--color-primary-light, #F0FDFA)' : '#fff',
  cursor: 'pointer',
  textAlign: 'center',
  font: 'inherit',
});

export default function PaymentMethodCards({ value, onChange, methods = PAYMENT_METHODS, disabled }) {
  return (
    <div style={{ display: 'flex', gap: 12 }}>
      {methods.map((m) => (
        <button key={m.value} type="button" disabled={disabled} style={cardStyle(value === m.value)} onClick={() => onChange(m.value)}>
          <div style={{ fontSize: 28 }}>{m.icon}</div>
          <div style={{ fontWeight: 600, marginTop: 6 }}>{m.label}</div>
        </button>
      ))}
    </div>
  );
}

/** Khối hiển thị mã QR và thông tin tài khoản khi chọn chuyển khoản / ví điện tử */
export function TransferInfo({ amount, content, method }) {
  return (
    <div style={{ padding: 16, border: '1px solid #E2E8F0', borderRadius: 8 }}>
      {method === 'VI_DIEN_TU' && (
        // Ví MoMo, ZaloPay… quét được mã VietQR: tiền chuyển vào tài khoản ngân hàng bên dưới
        <p className="muted" style={{ marginTop: 0 }}>Mở ứng dụng ví (MoMo, ZaloPay…), chọn quét mã QR. Ví chuyển tiền vào tài khoản ngân hàng của homestay bên dưới.</p>
      )}
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <img src={vietQrUrl(amount, content)} alt="Mã QR chuyển khoản" width={160} height={160} style={{ borderRadius: 8, background: '#F8FAFC' }} />
      <dl className="kv" style={{ gridTemplateColumns: '110px 1fr' }}>
        <dt>Ngân hàng</dt>
        <dd>{BANK_INFO.bankName}</dd>
        <dt>Số tài khoản</dt>
        <dd><strong>{BANK_INFO.accountNo}</strong></dd>
        <dt>Chủ tài khoản</dt>
        <dd>{BANK_INFO.accountName}</dd>
        <dt>Số tiền</dt>
        <dd className="money">{formatMoney(amount)}</dd>
        <dt>Nội dung</dt>
        <dd><strong>{content}</strong></dd>
      </dl>
    </div>
    </div>
  );
}
