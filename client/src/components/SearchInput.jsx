// Người phụ trách: Nguyễn Đức Trọng
// Ô tìm kiếm có biểu tượng kính lúp.  <SearchInput placeholder="Mã đơn, tên khách" value={q} onChange={(e) => setQ(e.target.value)} />
import { Search } from 'lucide-react';

export default function SearchInput({ className = '', ...rest }) {
  return (
    <div className={`search-box ${className}`.trim()}>
      <Search size={16} aria-hidden="true" />
      <input type="search" className="form-input" {...rest} />
    </div>
  );
}
