// Người phụ trách: Nguyễn Đức Trọng
// Ô tick kèm chữ.  <Checkbox label="Tôi đồng ý chính sách" checked={dongY} onChange={(e) => setDongY(e.target.checked)} />
export default function Checkbox({ label, className = '', ...rest }) {
  return (
    <label className={`checkbox-row ${className}`.trim()}>
      <input type="checkbox" {...rest} />
      <span>{label}</span>
    </label>
  );
}
