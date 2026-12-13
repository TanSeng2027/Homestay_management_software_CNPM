// Kiểm thử hàm tính của phân ca, chấm công và giao ca.
jest.mock('../src/config/db', () => ({}), { virtual: true });
jest.mock('../src/utils/AppError', () => class AppError extends Error {}, { virtual: true });
jest.mock('../src/utils/codeGenerator', () => ({}), { virtual: true });
jest.mock('../src/services/auditLog.service', () => ({ log: jest.fn() }), { virtual: true });
jest.mock('../src/services/param.service', () => ({ get: jest.fn() }), { virtual: true });
jest.mock('../src/services/approval.service', () => ({ create: jest.fn() }));
jest.mock('../src/models', () => ({}));

const staff = require('../src/services/staff.service');
const { cashByMethod } = require('../src/services/handover.service');

test('ca đêm 22:00–06:00 kết thúc sáng hôm sau (giờ Việt Nam)', () => {
  const w = staff.shiftWindow('2026-10-08', '22:00', '06:00');
  expect(w.start.toISOString()).toBe('2026-10-08T15:00:00.000Z');
  expect(w.end.toISOString()).toBe('2026-10-08T23:00:00.000Z');
});

test('ca sáng kết thúc cùng ngày', () => {
  const w = staff.shiftWindow('2026-10-08', '06:00', '14:00');
  expect(w.end.toISOString()).toBe('2026-10-08T07:00:00.000Z');
});

test('vào ca trễ quá 5 phút là Đi trễ', () => {
  const start = new Date('2026-10-08T06:00:00+07:00');
  expect(staff.attendanceStatus(new Date('2026-10-08T05:56:00+07:00'), start)).toBe('DUNG_GIO');
  expect(staff.attendanceStatus(new Date('2026-10-08T06:05:00+07:00'), start)).toBe('DUNG_GIO');
  expect(staff.attendanceStatus(new Date('2026-10-08T06:06:00+07:00'), start)).toBe('DI_TRE');
});

test('mondayOf: Chủ nhật thuộc tuần bắt đầu Thứ Hai trước đó', () => {
  expect(staff.mondayOf('2026-10-11')).toBe('2026-10-05'); // CN
  expect(staff.mondayOf('2026-10-05')).toBe('2026-10-05'); // T2
  expect(staff.mondayOf('2026-10-08')).toBe('2026-10-05'); // T5
});

test('giờ công làm tròn 1 chữ số', () => {
  expect(staff.hoursWorked('2026-10-08T05:56:00+07:00', '2026-10-08T14:02:00+07:00')).toBe(8.1);
  expect(staff.hoursWorked('2026-10-08T05:56:00+07:00', null)).toBe(0);
});

test('giao ca: tiền theo phương thức = thu trừ hoàn', () => {
  const out = cashByMethod([
    { MaPT: 'TIEN_MAT', MaLoaiGD: 'THU_COC', SoTien: 500000 },
    { MaPT: 'TIEN_MAT', MaLoaiGD: 'THANH_TOAN', SoTien: 3000000 },
    { MaPT: 'TIEN_MAT', MaLoaiGD: 'HOAN_TIEN', SoTien: 50000 },
    { MaPT: 'CHUYEN_KHOAN', MaLoaiGD: 'THANH_TOAN', SoTien: 2360000 },
  ]);
  expect(out).toEqual({ TIEN_MAT: 3450000, CHUYEN_KHOAN: 2360000, VI_DIEN_TU: 0 });
});
