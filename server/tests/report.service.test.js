// Kiểm thử các hàm tính của báo cáo: kỳ, phân bổ giảm giá, thuế, số đêm trong kỳ.
jest.mock('../src/config/db', () => ({}), { virtual: true });
jest.mock(
  '../src/utils/AppError',
  () =>
    class AppError extends Error {
      constructor(code, message) {
        super(message);
        this.code = code;
      }
    },
  { virtual: true },
);
jest.mock('../src/services/auditLog.service', () => ({ log: jest.fn() }), { virtual: true });
jest.mock('../src/models', () => ({}));

const r = require('../src/services/report.service');

describe('periodRange và previousValue', () => {
  test('tháng 12 sang năm sau', () => {
    expect(r.periodRange('THANG', '2026-12')).toMatchObject({ from: '2026-12-01', to: '2027-01-01' });
  });
  test('ngày và năm', () => {
    expect(r.periodRange('NGAY', '2026-10-08')).toMatchObject({ from: '2026-10-08', to: '2026-10-09' });
    expect(r.periodRange('NAM', '2026')).toMatchObject({ from: '2026-01-01', to: '2027-01-01' });
  });
  test('sai định dạng', () => {
    expect(() => r.periodRange('THANG', '10/2026')).toThrow();
    expect(() => r.periodRange('QUY', '2026')).toThrow();
  });
  test('kỳ trước', () => {
    expect(r.previousValue('THANG', '2026-01')).toBe('2025-12');
    expect(r.previousValue('NGAY', '2026-03-01')).toBe('2026-02-28');
    expect(r.previousValue('NAM', '2026')).toBe('2025');
  });
});

describe('allocateDiscount', () => {
  test('chia theo tỷ lệ, tổng sau giảm đúng bằng tổng trừ giảm giá', () => {
    const out = r.allocateDiscount({ TIEN_PHONG: 1200000, THUE_XE: 300000, AN_UONG: 100001 }, 100000);
    expect(Object.values(out).reduce((s, v) => s + v, 0)).toBe(1600001 - 100000);
    expect(out.THUE_XE).toBe(300000 - Math.floor((100000 * 300000) / 1600001));
  });
  test('không giảm thì giữ nguyên', () => {
    expect(r.allocateDiscount({ TIEN_PHONG: 500000 }, 0)).toEqual({ TIEN_PHONG: 500000 });
  });
});

describe('computeTax', () => {
  const cats = [
    { MaHangMuc: 'TIEN_PHONG', TenHangMuc: 'Tiền phòng', ThueSuatGTGT: '5.00', ThueSuatTNCN: '2.00' },
    { MaHangMuc: 'AN_UONG', TenHangMuc: 'Ăn uống', ThueSuatGTGT: '3.00', ThueSuatTNCN: '1.50' },
    { MaHangMuc: 'TOUR', TenHangMuc: 'Tour', ThueSuatGTGT: '5.00', ThueSuatTNCN: '2.00' },
  ];
  test('thuế theo từng hạng mục và dòng tổng; bỏ hạng mục không có doanh thu', () => {
    const out = r.computeTax({ TIEN_PHONG: 45600000, AN_UONG: 3000000 }, cats);
    expect(out.rows).toHaveLength(2);
    expect(out.rows[0]).toMatchObject({ thueGTGT: 2280000, thueTNCN: 912000, tongThue: 3192000 });
    expect(out.rows[1]).toMatchObject({ thueGTGT: 90000, thueTNCN: 45000 });
    expect(out.tong).toEqual({ doanhThu: 48600000, thueGTGT: 2370000, thueTNCN: 957000, tongThue: 3327000 });
  });
});

describe('nightsInRange và percentChange', () => {
  test('đơn vắt qua đầu/cuối tháng chỉ tính đêm trong tháng', () => {
    expect(r.nightsInRange('2026-09-29', '2026-10-02', '2026-10-01', '2026-11-01')).toBe(1);
    expect(r.nightsInRange('2026-10-30', '2026-11-03', '2026-10-01', '2026-11-01')).toBe(2);
    expect(r.nightsInRange('2026-11-01', '2026-11-03', '2026-10-01', '2026-11-01')).toBe(0);
  });
  test('so sánh phần trăm', () => {
    expect(r.percentChange(112, 100)).toBe(12);
    expect(r.percentChange(5, 0)).toBeNull();
  });
});
