// Kiểm thử hàm định dạng dùng chung (chạy: npm test)
import { describe, expect, it } from 'vitest';
import formatMoney, { formatMoneyShort } from './formatMoney';
import formatDate, { formatShortDate } from './formatDate';
import { getStatus } from '../constants/status';

describe('formatMoney – tiền dạng "1.200.000 đ"', () => {
  it('có dấu chấm hàng nghìn và chữ đ', () => {
    expect(formatMoney(1200000)).toBe('1.200.000 đ');
    expect(formatMoney(0)).toBe('0 đ');
    expect(formatMoney(1200000, false)).toBe('1.200.000');
  });
  it('giá trị rỗng hiện "—"', () => {
    expect(formatMoney(null)).toBe('—');
    expect(formatMoney('abc')).toBe('—');
  });
  it('rút gọn cho trục biểu đồ', () => {
    expect(formatMoneyShort(1500000)).toBe('1,5 tr');
  });
});

describe('formatDate – ngày dạng "08/10/2026"', () => {
  it('chuỗi YYYY-MM-DD không bị lệch ngày', () => {
    expect(formatDate('2026-10-08')).toBe('08/10/2026');
    expect(formatShortDate('2026-10-08')).toBe('08/10');
  });
  it('giá trị rỗng hiện "—"', () => {
    expect(formatDate('')).toBe('—');
  });
});

describe('getStatus – nhãn trạng thái', () => {
  it('trả đúng nhãn và màu theo design system', () => {
    expect(getStatus('booking', 'CHO_XAC_NHAN')).toEqual({ label: 'Chờ xác nhận', color: 'yellow' });
    expect(getStatus('room', 'BAO_TRI')).toEqual({ label: 'Bảo trì', color: 'red' });
  });
  it('mã chưa khai báo vẫn hiện được, không vỡ trang', () => {
    expect(getStatus('booking', 'MOI_LA').label).toBe('Moi la');
  });
});
