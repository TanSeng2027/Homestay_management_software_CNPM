// Người phụ trách: Nguyễn Đức Trọng
// Hiển thị điểm sao: "4,8 ★ (126 đánh giá)". Chưa có đánh giá thì hiện "Chưa có đánh giá".
import { Star } from 'lucide-react';

export function formatScore(value) {
  return Number(value || 0).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export default function StarRating({ value = 0, count, size = 16, compact = false }) {
  if (!count) return <span className="hs-rating hs-rating--none">Chưa có đánh giá</span>;
  return (
    <span className="hs-rating" aria-label={`${formatScore(value)} trên 5 sao, ${count} đánh giá`}>
      <Star size={size} className="hs-rating__star" fill="currentColor" aria-hidden />
      <strong>{formatScore(value)}</strong>
      {!compact && <span className="hs-rating__count">({count} đánh giá)</span>}
    </span>
  );
}

/** 5 ngôi sao tô theo số sao (dùng trong danh sách đánh giá). */
export function Stars({ value = 0, size = 14 }) {
  return (
    <span className="stars" aria-label={`${value} sao`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} fill={i <= value ? 'currentColor' : 'none'} className={i <= value ? '' : 'stars__empty'} aria-hidden />
      ))}
    </span>
  );
}
