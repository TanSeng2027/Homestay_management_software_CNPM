// Người phụ trách: Nguyễn Đức Trọng
// Thẻ nền trắng, viền mảnh, bo 8 px.
//   <Card title="Thông tin khách" extra={<Button size="sm" variant="ghost">Sửa</Button>}>…</Card>
export default function Card({ title, extra, className = '', children, ...rest }) {
  return (
    <section className={`card ${className}`.trim()} {...rest}>
      {(title || extra) && (
        <div className="card-header">
          {title ? <h3 className="card-title">{title}</h3> : <span />}
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}
