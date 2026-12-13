// Người phụ trách: Nguyễn Đức Trọng
// Thẻ homestay trong kết quả tìm kiếm.
//   variant="grid": thẻ dọc 3 cột (MH06)   variant="list": thẻ ngang ảnh 240px (MH33)
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import formatMoney from '../../utils/formatMoney';
import HomestayImage from './HomestayImage';
import StarRating from './StarRating';
import AmenityChips from './AmenityChips';

/** Địa chỉ ngắn: 2 phần cuối trước tỉnh ("Phường 4, Đà Lạt") */
export function shortAddress(diaChi = '') {
  const parts = diaChi.split(',').map((s) => s.trim()).filter(Boolean);
  return parts.length > 2 ? parts.slice(-3, -1).join(', ') : diaChi;
}

export default function HomestayCard({ item, variant = 'grid', linkSearch = '', highlighted, onHover }) {
  const to = `/homestays/${item.maHomestay}${linkSearch ? `?${linkSearch}` : ''}`;
  const hover = onHover ? { onMouseEnter: () => onHover(item.maHomestay), onMouseLeave: () => onHover(null) } : {};

  if (variant === 'list') {
    return (
      <article id={`hs-${item.maHomestay}`} className={`hs-card hs-card--list${highlighted ? ' is-highlighted' : ''}`} {...hover}>
        <Link to={to} className="hs-card__media" tabIndex={-1} aria-hidden>
          <HomestayImage src={item.anhBia} seed={item.maHomestay} alt="" />
        </Link>
        <div className="hs-card__body">
          <div className="hs-card__top">
            <div>
              <h3 className="hs-card__title"><Link to={to}>{item.tenHomestay}</Link></h3>
              <p className="hs-card__addr"><MapPin size={14} aria-hidden /> {shortAddress(item.diaChi)}</p>
            </div>
            <StarRating value={item.diemTB} count={item.soDanhGia} />
          </div>
          <AmenityChips items={item.tienNghi} />
          <div className="hs-card__bottom">
            <div>
              {item.soPhongTrong <= 3 ? (
                <span className="hs-card__left">Còn {item.soPhongTrong} phòng</span>
              ) : (
                <span className="hs-card__ok">Còn {item.soPhongTrong} phòng phù hợp</span>
              )}
              <p className="hs-card__price">
                <strong>{formatMoney(item.giaTu)}</strong>/đêm
                {item.tongTien ? <span className="hs-card__total"> – tổng {formatMoney(item.tongTien)}</span> : null}
              </p>
            </div>
            <Link to={to} className="btn btn-primary">Xem phòng</Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="hs-card hs-card--grid">
      <Link to={to} className="hs-card__media" tabIndex={-1} aria-hidden>
        <HomestayImage src={item.anhBia} seed={item.maHomestay} alt="" />
      </Link>
      <div className="hs-card__body">
        <h3 className="hs-card__title"><Link to={to}>{item.tenHomestay}</Link></h3>
        <p className="hs-card__addr"><MapPin size={14} aria-hidden /> {shortAddress(item.diaChi)}</p>
        <StarRating value={item.diemTB} count={item.soDanhGia} />
        <p className="hs-card__price">
          từ <strong>{formatMoney(item.giaTu)}</strong>/đêm
        </p>
        <AmenityChips items={item.tienNghi} max={3} />
      </div>
    </article>
  );
}
