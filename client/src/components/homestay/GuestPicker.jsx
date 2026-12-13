// Người phụ trách: Nguyễn Đức Trọng
// Ô "Số khách": bấm mở bảng nhỏ chọn người lớn / trẻ em.
import { useEffect, useRef, useState } from 'react';
import { Users } from 'lucide-react';
import NumberStepper from '../NumberStepper';

export function guestLabel(soNguoiLon, soTreEm) {
  return `${soNguoiLon} người lớn${soTreEm ? ` · ${soTreEm} trẻ em` : ''}`;
}

export default function GuestPicker({ soNguoiLon, soTreEm, onChange, label = 'Số khách' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div className="form-field guest-picker" ref={ref}>
      <span className="form-label">{label}</span>
      <button type="button" className="form-input guest-picker__btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Users size={16} aria-hidden /> {guestLabel(soNguoiLon, soTreEm)}
      </button>
      {open && (
        <div className="guest-picker__panel" role="dialog" aria-label="Chọn số khách">
          <NumberStepper label="Người lớn" value={soNguoiLon} min={1} max={20} onChange={(n) => onChange({ soNguoiLon: n, soTreEm })} />
          <NumberStepper label="Trẻ em" value={soTreEm} min={0} max={10} onChange={(n) => onChange({ soNguoiLon, soTreEm: n })} />
          <button type="button" className="btn btn-primary btn-sm btn-block" onClick={() => setOpen(false)}>Xong</button>
        </div>
      )}
    </div>
  );
}
