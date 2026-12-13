// Người phụ trách: Nguyễn Đức Trọng
// Chọn ngày. value và onChange dùng chuỗi "YYYY-MM-DD" (không phải event).
//   <DatePicker label="Ngày nhận" required value={ngayNhan} onChange={setNgayNhan} min={todayStr()} error={loi} />
import { useId } from 'react';
import Field from './Field';
import describedBy from './describedBy';

export default function DatePicker({ id, label, hint, error, required, value, onChange, className = '', ...rest }) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <Field id={inputId} label={label} required={required} hint={hint} error={error} className={className}>
      <input
        id={inputId}
        type="date"
        className={`form-input${error ? ' is-invalid' : ''}`}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        {...rest}
      />
    </Field>
  );
}
