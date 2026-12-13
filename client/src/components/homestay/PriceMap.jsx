// Người phụ trách: Nguyễn Đức Trọng
// Bản đồ minh họa có ghim giá (MH33, cột phải).
// CSDL chưa có tọa độ homestay nên vị trí ghim được rải cố định theo mã – chỉ để minh họa.
// Khi có cột tọa độ, thay bằng thư viện bản đồ thật (VD: leaflet) và giữ nguyên props.
import { formatMoneyShort } from '../../utils/formatMoney';

function pinPosition(key, i) {
  const sum = [...String(key)].reduce((s, ch, k) => s + ch.charCodeAt(0) * (k + 3), 0);
  return { x: 12 + ((sum * 37 + i * 53) % 76), y: 14 + ((sum * 17 + i * 29) % 70) };
}

export default function PriceMap({ items = [], activeId, onPinClick, title = 'Đà Lạt' }) {
  return (
    <div className="price-map" role="img" aria-label={`Bản đồ minh họa ${items.length} homestay`}>
      <svg className="price-map__bg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <rect width="100" height="100" fill="#e8f1ec" />
        <path d="M0,70 C20,60 35,78 55,66 S85,52 100,60 L100,100 L0,100 Z" fill="#d5e8dc" />
        <path d="M60,0 C55,20 70,30 62,48 S58,80 66,100" stroke="#bcd9ea" strokeWidth="5" fill="none" />
        <ellipse cx="38" cy="42" rx="9" ry="5" fill="#bcd9ea" />
        <path d="M0,30 L100,22 M10,0 L28,100 M0,85 L100,78" stroke="#fff" strokeWidth="1.2" fill="none" />
      </svg>
      <span className="price-map__label">{title} · vị trí minh họa</span>
      {items.map((item, i) => {
        const { x, y } = pinPosition(item.maHomestay, i);
        const active = activeId === item.maHomestay;
        return (
          <button
            key={item.maHomestay}
            type="button"
            className={`price-pin${active ? ' is-active' : ''}`}
            style={{ left: `${x}%`, top: `${y}%` }}
            onClick={() => onPinClick?.(item)}
            title={item.tenHomestay}
          >
            {formatMoneyShort(item.giaTu)}
          </button>
        );
      })}
    </div>
  );
}
