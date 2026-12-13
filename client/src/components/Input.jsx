// Người phụ trách: Nguyễn Đức Trọng
// Ô nhập có nhãn phía trên và dòng lỗi đỏ phía dưới. onChange nhận event như ô <input> thường.
//   <Input label="Họ tên khách" required value={hoTen} onChange={(e) => setHoTen(e.target.value)} error={loi.hoTen} />
//   <Input label="Ghi chú" multiline rows={3} … />            ô nhiều dòng
//   <Input label="Email" type="email" hint="Dùng để nhận xác nhận" … />
import { useId } from 'react';
import Field from './Field';
import describedBy from './describedBy';

export default function Input({ id, label, hint, error, required, multiline = false, rows = 3, className = '', ...rest }) {
  const autoId = useId();
  const inputId = id || autoId;
  const props = {
    id: inputId,
    className: `form-input${error ? ' is-invalid' : ''}`,
    required,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy(inputId, hint, error),
    ...rest,
  };
  return (
    <Field id={inputId} label={label} required={required} hint={hint} error={error} className={className}>
      {multiline ? <textarea rows={rows} {...props} /> : <input {...props} />}
    </Field>
  );
}
