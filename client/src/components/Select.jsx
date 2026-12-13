// Người phụ trách: Nguyễn Đức Trọng
// Danh sách chọn. options: [{ value, label }] hoặc mảng chuỗi. onChange nhận event.
//   <Select label="Lý do hủy" required placeholder="Chọn lý do" options={LY_DO} value={lyDo}
//           onChange={(e) => setLyDo(e.target.value)} error={loi} />
import { useId } from 'react';
import Field from './Field';
import describedBy from './describedBy';

export default function Select({ id, label, hint, error, required, options = [], placeholder, className = '', ...rest }) {
  const autoId = useId();
  const selectId = id || autoId;
  return (
    <Field id={selectId} label={label} required={required} hint={hint} error={error} className={className}>
      <select
        id={selectId}
        className={`form-input${error ? ' is-invalid' : ''}`}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(selectId, hint, error)}
        {...rest}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const o = typeof opt === 'object' ? opt : { value: opt, label: opt };
          return (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          );
        })}
      </select>
    </Field>
  );
}
