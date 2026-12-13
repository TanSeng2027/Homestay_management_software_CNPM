// Người phụ trách: Nguyễn Đức Trọng
// Nút bấm theo design system.
//   <Button onClick={luu}>Lưu</Button>                       nút chính (xanh ngọc)
//   <Button variant="secondary">Hủy</Button>                  nút phụ (viền xám)
//   <Button variant="danger">Xóa</Button>                     nguy hiểm (đỏ); "danger-outline" = viền đỏ
//   <Button variant="ghost" size="sm">Xem</Button>            nút chữ; size: "sm" | "md" | "lg" (cao 44 px)
//   <Button loading={dangLuu}>Lưu</Button>                    hiện vòng xoay, tự khóa nút
export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  loading = false,
  block = false,
  icon = null,
  disabled,
  className = '',
  children,
  ...rest
}) {
  const classes = ['btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, block && 'btn-block', !children && icon && 'btn-icon', className]
    .filter(Boolean)
    .join(' ');
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className="btn-spinner" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
