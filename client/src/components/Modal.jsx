// Người phụ trách: Nguyễn Đức Trọng
// Hộp thoại giữa màn hình, hoặc drawer trượt từ bên phải (variant="drawer").
// Bấm nền mờ hoặc phím Esc để đóng.
//   <Modal open={mo} title="Sửa dịch vụ" onClose={() => setMo(false)}
//          footer={<><Button variant="secondary" onClick={dong}>Hủy</Button><Button onClick={luu}>Lưu</Button></>}>
//     …nội dung…
//   </Modal>
//   <Modal open variant="drawer" width={560} title="Đơn DP001" onClose={dong}>…</Modal>
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export default function Modal({ open, title, onClose, footer, children, width, variant = 'modal', closeOnBackdrop = true }) {
  const titleId = useId();
  const panelRef = useRef(null);
  // Trang thường truyền onClose={() => ...} (hàm mới mỗi lần vẽ lại). Giữ bản mới nhất trong ref để
  // effect bên dưới chỉ chạy khi mở/đóng; nếu phụ thuộc onClose thì mỗi phím gõ lại focus vào khung
  // hộp thoại và ô đang nhập mất con trỏ.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current?.();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  if (!open) return null;

  const isDrawer = variant === 'drawer';
  const onBackdrop = (e) => {
    if (closeOnBackdrop && e.target === e.currentTarget) onClose?.();
  };
  const closeButton = onClose && (
    <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">
      <X size={20} />
    </button>
  );

  return createPortal(
    <div className={isDrawer ? 'drawer-backdrop' : 'modal-backdrop'} onMouseDown={onBackdrop}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={isDrawer ? 'drawer' : 'modal'}
        style={width ? (isDrawer ? { width } : { maxWidth: width }) : undefined}
      >
        {isDrawer ? (
          <>
            <div className="drawer-header">
              <h2 id={titleId} className="drawer-title">{title}</h2>
              {closeButton}
            </div>
            <div className="drawer-body">{children}</div>
            {footer && <div className="drawer-footer">{footer}</div>}
          </>
        ) : (
          <>
            {(title || onClose) && (
              <div className="modal-header">
                <h2 id={titleId} className="modal-title">{title}</h2>
                {closeButton}
              </div>
            )}
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-actions">{footer}</div>}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
