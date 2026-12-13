// Người phụ trách: Nguyễn Đức Trọng
// Bảng dữ liệu. Mỗi cột: { key, title, render?, align?, width? }.
//   <Table rowKey="MaDP" loading={dangTai} emptyText="Không có đơn phù hợp" onRowClick={(row) => mo(row.MaDP)}
//          columns={[
//            { key: 'MaDP', title: 'Mã đơn' },
//            { key: 'TongTien', title: 'Tổng tiền', align: 'right', render: (r) => formatMoney(r.TongTien) },
//            { key: 'MaTT', title: 'Trạng thái', render: (r) => <StatusBadge type="booking" status={r.MaTT} /> },
//          ]}
//          data={rows} />
import Skeleton from './Skeleton';

const cellClass = (align) => (align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : undefined);

export default function Table({ columns = [], data = [], rowKey = 'id', loading = false, emptyText = 'Chưa có dữ liệu', onRowClick, dense = false, className = '' }) {
  const keyOf = (row, i) => (typeof rowKey === 'function' ? rowKey(row, i) : row?.[rowKey] ?? i);
  const rows = Array.isArray(data) ? data : [];
  return (
    <div className="table-wrap">
      <table className={`table${dense ? ' table-dense' : ''} ${className}`.trim()}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={cellClass(col.align)} style={col.width ? { width: col.width } : undefined} scope="col">
                {col.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length}>
                <Skeleton rows={5} />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="table-empty">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr
                key={keyOf(row, i)}
                className={onRowClick ? 'is-clickable' : undefined}
                onClick={onRowClick ? () => onRowClick(row, i) : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key} className={cellClass(col.align)}>
                    {col.render ? col.render(row, i) : row?.[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
