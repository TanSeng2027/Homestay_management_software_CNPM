// Người phụ trách: Nguyễn Đức Trọng
// Hộp thoại xác nhận trước thao tác khó hoàn tác (xóa, hủy, khóa…).
//   <ConfirmDialog open={mo} danger title="Xóa loại phòng?" message="Không thể hoàn tác."
//                  confirmText="Xóa" cancelText="Giữ lại" loading={dangXoa}
//                  onConfirm={xoa} onCancel={() => setMo(false)} />
import Button from './Button';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  title = 'Bạn chắc chắn chứ?',
  message,
  children,
  confirmText = 'Xác nhận',
  cancelText = 'Hủy',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={loading ? undefined : onCancel}
      width={440}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmText}
          </Button>
        </>
      }
    >
      {message && <p>{message}</p>}
      {children}
    </Modal>
  );
}
