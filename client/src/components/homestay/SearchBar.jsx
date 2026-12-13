// Người phụ trách: Nguyễn Đức Trọng
// Thanh tìm kiếm: Địa điểm, Ngày nhận, Ngày trả, Số khách, Mức giá, nút "Tìm phòng".
// Dùng ở banner MH06 (variant="hero") và khi bấm "Sửa" ở MH33.
import { useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import DatePicker from '../DatePicker';
import Select from '../Select';
import GuestPicker from './GuestPicker';
import { PRICE_RANGES, rangeValueOf } from './PRICE';
import { dateFromToday, validateDates } from '../../utils/searchParams';

export default function SearchBar({ initial, onSearch, variant = 'hero' }) {
  const [v, setV] = useState(() => ({ ...initial }));
  const [error, setError] = useState('');
  const set = (patch) => {
    setV((old) => ({ ...old, ...patch }));
    setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    const msg = validateDates(v.ngayNhan, v.ngayTra);
    if (msg) {
      setError(msg);
      return;
    }
    onSearch({ ...v, page: 1 });
  };

  const onPrice = (e) => {
    const r = PRICE_RANGES.find((x) => x.value === e.target.value) || PRICE_RANGES[0];
    set({ giaMin: r.giaMin, giaMax: r.giaMax });
  };

  return (
    <form className={`search-bar search-bar--${variant}`} onSubmit={submit} noValidate>
      <div className="form-field search-bar__place">
        <label className="form-label" htmlFor="sb-place">Địa điểm</label>
        <div className="input-icon">
          <MapPin size={16} aria-hidden />
          <input
            id="sb-place"
            className="form-input"
            placeholder="Bạn muốn đi đâu? VD: Đà Lạt"
            value={v.diaDiem}
            onChange={(e) => set({ diaDiem: e.target.value })}
          />
        </div>
      </div>
      <DatePicker
        label="Ngày nhận"
        value={v.ngayNhan}
        min={dateFromToday(0)}
        onChange={(ngayNhan) => set({ ngayNhan, ngayTra: v.ngayTra && v.ngayTra <= ngayNhan ? '' : v.ngayTra })}
      />
      <DatePicker label="Ngày trả" value={v.ngayTra} min={v.ngayNhan || dateFromToday(1)} onChange={(ngayTra) => set({ ngayTra })} />
      <GuestPicker soNguoiLon={v.soNguoiLon} soTreEm={v.soTreEm} onChange={set} />
      <Select
        label="Mức giá"
        value={rangeValueOf(v.giaMin, v.giaMax)}
        onChange={onPrice}
        options={PRICE_RANGES.map(({ value, label }) => ({ value, label }))}
      />
      <button type="submit" className="btn btn-accent btn-lg search-bar__submit">
        <Search size={18} aria-hidden /> Tìm phòng
      </button>
      {error && (
        <p className="search-bar__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
