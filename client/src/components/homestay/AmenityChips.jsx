// Người phụ trách: Nguyễn Đức Trọng
import amenityIcon from './amenityIcons';

export default function AmenityChips({ items = [], max = 3 }) {
  const shown = items.slice(0, max);
  const more = items.length - shown.length;
  return (
    <ul className="hs-chips">
      {shown.map((name) => {
        const Icon = amenityIcon(name);
        return (
          <li key={name} className="hs-chip">
            <Icon size={14} aria-hidden /> {name}
          </li>
        );
      })}
      {more > 0 && <li className="hs-chip hs-chip--more">+{more}</li>}
    </ul>
  );
}
