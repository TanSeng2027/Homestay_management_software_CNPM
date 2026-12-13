// Người phụ trách: Nguyễn Đức Trọng
// Phân trang ở cuối bảng.  <Pagination page={trang} pageSize={10} total={tong} onChange={setTrang} />
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Danh sách số trang có dấu "…": 1 … 4 5 6 … 12 */
function pageList(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

export default function Pagination({ page = 1, pageSize = 10, total = 0, onChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className="pagination" aria-label="Phân trang">
      <span className="pagination__info">
        Hiển thị {from}–{to} / {total}
      </span>
      <div className="pagination__pages">
        <button type="button" className="pagination__btn" onClick={() => onChange?.(page - 1)} disabled={page <= 1} aria-label="Trang trước">
          <ChevronLeft size={16} />
        </button>
        {pageList(page, totalPages).map((p) =>
          typeof p === 'string' ? (
            <span key={p} className="pagination__btn" aria-hidden="true" style={{ border: 0 }}>…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`pagination__btn${p === page ? ' active' : ''}`}
              aria-current={p === page ? 'page' : undefined}
              onClick={() => onChange?.(p)}
            >
              {p}
            </button>
          ),
        )}
        <button type="button" className="pagination__btn" onClick={() => onChange?.(page + 1)} disabled={page >= totalPages} aria-label="Trang sau">
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  );
}
