// Người phụ trách: Nguyễn Đức Trọng
// Khung chung cho mọi ô nhập: nhãn phía trên, dòng gợi ý xám và dòng lỗi đỏ phía dưới.
// Input, Select, DatePicker, NumberStepper đều dùng khung này để trông giống nhau.
export default function Field({ id, label, required, hint, error, children, className = '' }) {
  return (
    <div className={`form-field ${className}`.trim()}>
      {label && (
        <label className={`form-label${required ? ' required' : ''}`} htmlFor={id}>
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="form-hint" id={`${id}-hint`}>{hint}</p>}
      {error && (
        <p className="form-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
