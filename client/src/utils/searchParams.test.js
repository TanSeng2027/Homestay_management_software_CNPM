import { describe, expect, test } from 'vitest';
import { nightsBetween, readSearch, toApiParams, toQueryString, validateDates } from './searchParams';

describe('searchParams', () => {
  test('URL -> điều kiện -> URL giữ nguyên', () => {
    const qs = 'diaDiem=%C4%90%C3%A0+L%E1%BA%A1t&ngayNhan=2026-12-20&ngayTra=2026-12-22&soNguoiLon=2&tienNghi=Wifi%2CH%E1%BB%93+b%C6%A1i';
    const values = readSearch(new URLSearchParams(qs));
    expect(values.diaDiem).toBe('Đà Lạt');
    expect(values.tienNghi).toEqual(['Wifi', 'Hồ bơi']);
    expect(toQueryString(values)).toBe(qs);
  });

  test('số khách = người lớn + trẻ em; thiếu một ngày thì không gửi ngày', () => {
    const p = toApiParams({ soNguoiLon: 2, soTreEm: 1, ngayNhan: '2026-12-20', ngayTra: '' });
    expect(p.soKhach).toBe(3);
    expect(p.ngayNhan).toBeUndefined();
  });

  test('kiểm tra ngày', () => {
    const today = new Date(2026, 11, 13);
    expect(validateDates('2026-12-20', '2026-12-22', today)).toBe('');
    expect(validateDates('2026-12-20', '2026-12-20', today)).toMatch(/sau ngày nhận/);
    expect(validateDates('2026-12-01', '2026-12-03', today)).toMatch(/quá khứ/);
    expect(validateDates('2026-12-20', '', today)).toMatch(/cả ngày/);
    expect(nightsBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
});
