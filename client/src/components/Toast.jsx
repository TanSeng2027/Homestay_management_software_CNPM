// Người phụ trách: Nguyễn Đức Trọng
// Thông báo nổi góc phải, tự tắt sau 4 giây. Gọi được ở bất kỳ đâu, không cần hook:
//   import { toast } from '../../components/Toast';
//   toast.success('Đã lưu thay đổi');   toast.error('Không lưu được');   toast.warning('…');   toast('…')
// <Toaster /> được gắn một lần trong App.jsx.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const listeners = new Set();
let nextId = 1;

function push(message, type = 'info', duration = 4000) {
  const item = { id: nextId++, message, type, duration };
  listeners.forEach((fn) => fn(item));
  return item.id;
}

// eslint-disable-next-line react-refresh/only-export-components -- các trang gọi toast.success() trực tiếp
export function toast(message, type = 'info') {
  return push(message, type);
}
toast.success = (message) => push(message, 'success');
toast.error = (message) => push(message, 'error', 6000);
toast.warning = (message) => push(message, 'warning', 5000);
toast.info = (message) => push(message, 'info');

const ICONS = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info };

export function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const add = (item) => {
      setItems((list) => [...list.slice(-4), item]);
      setTimeout(() => setItems((list) => list.filter((x) => x.id !== item.id)), item.duration);
    };
    listeners.add(add);
    return () => listeners.delete(add);
  }, []);

  const close = (id) => setItems((list) => list.filter((x) => x.id !== id));

  return createPortal(
    <div className="toast-region" aria-live="polite">
      {items.map((t) => {
        const Icon = ICONS[t.type] || Info;
        return (
          <div key={t.id} className={`toast toast--${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
            <Icon size={20} className="toast__icon" aria-hidden="true" />
            <span className="toast__text">{t.message}</span>
            <button type="button" className="modal-close" onClick={() => close(t.id)} aria-label="Đóng thông báo">
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

