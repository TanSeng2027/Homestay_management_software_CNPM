// Người phụ trách: Nguyễn Đức Trọng
// Bộ lọc bên trái MH06 / MH33: khoảng giá, loại phòng, tiện nghi, số sao, hủy miễn phí, "Xóa lọc".
import { Star } from 'lucide-react';
import formatMoney from '../../utils/formatMoney';
import { AMENITY_FILTERS, PRICE_MAX, PRICE_MIN, ROOM_TYPE_FILTERS } from '../../utils/searchParams';
import Checkbox from '../Checkbox';

export default function FilterPanel({ values, onChange, onReset, showRoomType = true, freeCancel = true }) {
  const giaMax = values.giaMax === '' || values.giaMax === undefined ? PRICE_MAX : Number(values.giaMax);

  const toggleAmenity = (name) => {
    const has = values.tienNghi.includes(name);
    onChange({ tienNghi: has ? values.tienNghi.filter((x) => x !== name) : [...values.tienNghi, name] });
  };

  return (
    <aside className="filter-panel card" aria-label="Bộ lọc">
      <div className="filter-panel__head">
        <h2 className="card-title">Bộ lọc</h2>
        <button type="button" className="btn btn-link btn-sm" onClick={onReset}>Xóa lọc</button>
      </div>

      <section className="filter-panel__group">
        <h3>Giá mỗi đêm</h3>
        <input
          type="range"
          className="range"
          min={PRICE_MIN}
          max={PRICE_MAX}
          step={100000}
          value={giaMax}
          aria-label="Giá tối đa mỗi đêm"
          onChange={(e) => {
            const n = Number(e.target.value);
            onChange({ giaMax: n >= PRICE_MAX ? '' : n, giaMin: '' });
          }}
        />
        <div className="filter-panel__range">
          <span>{formatMoney(PRICE_MIN)}</span>
          <strong>{giaMax >= PRICE_MAX ? `${formatMoney(PRICE_MAX)}+` : `≤ ${formatMoney(giaMax)}`}</strong>
        </div>
      </section>

      {showRoomType && (
        <section className="filter-panel__group">
          <h3>Loại phòng</h3>
          {ROOM_TYPE_FILTERS.map((t) => (
            <label key={t.value || 'all'} className="checkbox-row">
              <input type="radio" name="loaiPhong" checked={values.loaiPhong === t.value} onChange={() => onChange({ loaiPhong: t.value })} />
              <span>{t.label}</span>
            </label>
          ))}
        </section>
      )}

      <section className="filter-panel__group">
        <h3>Tiện nghi</h3>
        {AMENITY_FILTERS.map((name) => (
          <Checkbox key={name} label={name} checked={values.tienNghi.includes(name)} onChange={() => toggleAmenity(name)} />
        ))}
      </section>

      <section className="filter-panel__group">
        <h3>Đánh giá</h3>
        {[5, 4, 3].map((s) => (
          <label key={s} className="checkbox-row">
            <input type="radio" name="soSao" checked={Number(values.soSao) === s} onChange={() => onChange({ soSao: s })} />
            <span className="filter-panel__stars">
              {s === 5 ? '5' : `${s}+`} <Star size={14} fill="currentColor" aria-hidden />
            </span>
          </label>
        ))}
        <label className="checkbox-row">
          <input type="radio" name="soSao" checked={!values.soSao} onChange={() => onChange({ soSao: '' })} />
          <span>Tất cả</span>
        </label>
      </section>

      {freeCancel && (
        <section className="filter-panel__group">
          <h3>Chính sách</h3>
          <Checkbox label="Hủy miễn phí trước 24 giờ" checked readOnly disabled />
          <p className="form-hint">Mọi homestay trên Góc Nhỏ đều áp dụng.</p>
        </section>
      )}
    </aside>
  );
}
