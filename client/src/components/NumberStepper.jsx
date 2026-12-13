// Người phụ trách: Nguyễn Đức Trọng
// Ô số có nút − / +. onChange nhận số (không phải event).
//   <NumberStepper label="Người lớn" min={1} max={6} value={soNguoiLon} onChange={setSoNguoiLon} />
import { useId } from 'react';
import { Minus, Plus } from 'lucide-react';
import Field from './Field';

export default function NumberStepper({ id, label, hint, error, required, value = 0, onChange, min = 0, max = Infinity, step = 1, disabled }) {
  const autoId = useId();
  const inputId = id || autoId;
  const current = Number(value) || 0;
  const clamp = (n) => Math.min(max, Math.max(min, n));
  const set = (n) => onChange?.(clamp(n));
  return (
    <Field id={inputId} label={label} required={required} hint={hint} error={error}>
      <div className={`number-stepper${error ? ' is-invalid' : ''}`}>
        <button type="button" onClick={() => set(current - step)} disabled={disabled || current <= min} aria-label="Giảm">
          <Minus size={16} />
        </button>
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          value={current}
          min={min}
          max={Number.isFinite(max) ? max : undefined}
          disabled={disabled}
          onChange={(e) => set(Number(e.target.value))}
        />
        <button type="button" onClick={() => set(current + step)} disabled={disabled || current >= max} aria-label="Tăng">
          <Plus size={16} />
        </button>
      </div>
    </Field>
  );
}
