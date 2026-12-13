// Người phụ trách: Nguyễn Đức Trọng
// Chọn khoảng ngày (ngày nhận – ngày trả). Chọn ngày nhận sau ngày trả thì tự đẩy ngày trả lên 1 ngày.
//   <DateRangePicker from={ngayNhan} to={ngayTra} onChange={({ from, to }) => …} min={todayStr()} />
import DatePicker from './DatePicker';

const nextDay = (ymd) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const date = new Date(y, m - 1, d + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

export default function DateRangePicker({ from, to, onChange, min, fromLabel = 'Ngày nhận', toLabel = 'Ngày trả', error, required }) {
  const changeFrom = (value) => {
    const fixTo = value && (!to || to <= value) ? nextDay(value) : to;
    onChange?.({ from: value, to: fixTo });
  };
  return (
    <div className="grid cols-2">
      <DatePicker label={fromLabel} value={from} onChange={changeFrom} min={min} required={required} />
      <DatePicker label={toLabel} value={to} onChange={(value) => onChange?.({ from, to: value })} min={from ? nextDay(from) : min} required={required} error={error} />
    </div>
  );
}
