// Kiểm thử roomService: các trường hợp ngày giao nhau, isRoomAvailable, changeStatus.
// Model được giả lập bằng một mảng đơn trong bộ nhớ nên không cần CSDL.
const { Op } = require('sequelize');

jest.mock('../src/config/db', () => ({ transaction: jest.fn((fn) => fn({ LOCK: { UPDATE: 'UPDATE' } })) }), { virtual: true });
jest.mock(
  '../src/utils/AppError',
  () =>
    class AppError extends Error {
      constructor(code, message, status) {
        super(message);
        this.code = code;
        this.status = status;
      }
    },
  { virtual: true },
);
jest.mock('../src/services/auditLog.service', () => ({ log: jest.fn() }), { virtual: true });
jest.mock('../src/models', () => ({
  DatPhong: { count: jest.fn(), findAll: jest.fn() },
  Phong: { findByPk: jest.fn(), findAll: jest.fn(), count: jest.fn() },
  LoaiPhong: {},
  KhachHang: {},
}));

const { DatPhong, Phong } = require('../src/models');
const roomService = require('../src/services/room.service');

// Đánh giá điều kiện where kiểu Sequelize trên một bản ghi (đủ dùng cho các toán tử trong service)
function matches(row, where) {
  return Object.entries(where).every(([field, cond]) => {
    if (cond === null || typeof cond !== 'object') return row[field] === cond;
    return Object.getOwnPropertySymbols(cond).every((op) => {
      const v = cond[op];
      if (op === Op.in) return v.includes(row[field]);
      if (op === Op.ne) return row[field] !== v;
      if (op === Op.lt) return row[field] < v;
      if (op === Op.gt) return row[field] > v;
      if (op === Op.gte) return row[field] >= v;
      throw new Error(`Toán tử chưa hỗ trợ: ${String(op)}`);
    });
  });
}

// Phòng 1 có đơn DP001 08/10 → 10/10 (đã xác nhận) và DP002 15/10 → 17/10 (đã hủy)
const bookings = [
  { MaDP: 'DP000001', MaPhong: 1, NgayNhan: '2026-10-08', NgayTra: '2026-10-10', MaTT: 'DA_XAC_NHAN' },
  { MaDP: 'DP000002', MaPhong: 1, NgayNhan: '2026-10-15', NgayTra: '2026-10-17', MaTT: 'DA_HUY' },
  { MaDP: 'DP000003', MaPhong: 2, NgayNhan: '2026-10-08', NgayTra: '2026-10-12', MaTT: 'DANG_O' },
];

beforeEach(() => {
  jest.clearAllMocks();
  DatPhong.count.mockImplementation(async ({ where }) => bookings.filter((b) => matches(b, where)).length);
});

describe('isOverlap', () => {
  const cases = [
    ['trùng hoàn toàn', '2026-10-08', '2026-10-10', true],
    ['nằm bên trong', '2026-10-08', '2026-10-09', true],
    ['bao trùm', '2026-10-07', '2026-10-11', true],
    ['giao phía trước', '2026-10-07', '2026-10-09', true],
    ['giao phía sau', '2026-10-09', '2026-10-12', true],
    ['trả đúng ngày đơn kia nhận', '2026-10-06', '2026-10-08', false],
    ['nhận đúng ngày đơn kia trả', '2026-10-10', '2026-10-12', false],
    ['hoàn toàn trước', '2026-10-01', '2026-10-03', false],
    ['hoàn toàn sau', '2026-10-20', '2026-10-22', false],
  ];
  test.each(cases)('%s', (_, start, end, expected) => {
    expect(roomService.isOverlap(start, end, '2026-10-08', '2026-10-10')).toBe(expected);
  });
});

describe('isRoomAvailable', () => {
  test('phòng bận khi khoảng ngày giao với đơn đã xác nhận', async () => {
    await expect(roomService.isRoomAvailable(1, '2026-10-09', '2026-10-11')).resolves.toBe(false);
  });

  test('khách mới nhận phòng đúng ngày khách cũ trả thì vẫn trống', async () => {
    await expect(roomService.isRoomAvailable(1, '2026-10-10', '2026-10-12')).resolves.toBe(true);
  });

  test('đơn đã hủy không giữ phòng', async () => {
    await expect(roomService.isRoomAvailable(1, '2026-10-15', '2026-10-17')).resolves.toBe(true);
  });

  test('đơn đang lưu trú vẫn giữ phòng', async () => {
    await expect(roomService.isRoomAvailable(2, '2026-10-11', '2026-10-13')).resolves.toBe(false);
  });

  test('bỏ qua chính đơn đang xét (excludeMaDP) khi xác nhận hoặc đổi phòng', async () => {
    await expect(roomService.isRoomAvailable(1, '2026-10-08', '2026-10-10', 'DP000001')).resolves.toBe(true);
  });

  test('chỉ xét đúng phòng được hỏi', async () => {
    await expect(roomService.isRoomAvailable(3, '2026-10-08', '2026-10-10')).resolves.toBe(true);
  });

  test('truyền transaction của bên gọi xuống truy vấn', async () => {
    const t = { id: 'tx' };
    await roomService.isRoomAvailable(1, '2026-10-20', '2026-10-21', null, t);
    expect(DatPhong.count).toHaveBeenCalledWith(expect.objectContaining({ transaction: t }));
  });
});

describe('assertDateRange', () => {
  test('ngày trả phải sau ngày nhận', () => {
    expect(() => roomService.assertDateRange('2026-10-10', '2026-10-10')).toThrow('Ngày trả phải sau ngày nhận');
    expect(() => roomService.assertDateRange('2026-10-10', '2026-10-08')).toThrow('Ngày trả phải sau ngày nhận');
  });

  test('ngày sai định dạng', () => {
    expect(() => roomService.assertDateRange('10/10/2026', '2026-10-12')).toThrow(/định dạng/);
    expect(() => roomService.assertDateRange('2026-02-30', '2026-03-02')).toThrow(/định dạng/);
  });

  test('tối đa 30 đêm', () => {
    expect(() => roomService.assertDateRange('2026-10-01', '2026-11-05')).toThrow(/30 đêm/);
    expect(() => roomService.assertDateRange('2026-10-01', '2026-10-31')).not.toThrow();
  });
});

describe('changeStatus', () => {
  function fakeRoom(maTT) {
    return { MaPhong: 1, SoPhong: 'P101', MaTT: maTT, update: jest.fn(async function update(v) { Object.assign(this, v); }) };
  }

  test('Sẵn sàng → Đang có khách khi nhận phòng', async () => {
    const room = fakeRoom('SAN_SANG');
    Phong.findByPk.mockResolvedValue(room);
    await roomService.changeStatus(1, 'DANG_CO_KHACH');
    expect(room.MaTT).toBe('DANG_CO_KHACH');
  });

  test('Đang có khách → Chờ dọn khi trả phòng', async () => {
    const room = fakeRoom('DANG_CO_KHACH');
    Phong.findByPk.mockResolvedValue(room);
    await roomService.changeStatus(1, 'CHO_DON');
    expect(room.update).toHaveBeenCalledWith({ MaTT: 'CHO_DON' }, { transaction: null });
  });

  test('không cho nhận khách vào phòng đang dọn', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom('DANG_DON'));
    await expect(roomService.changeStatus(1, 'DANG_CO_KHACH')).rejects.toMatchObject({ code: 'ROOM_INVALID_TRANSITION' });
  });

  test('cùng trạng thái thì không cập nhật', async () => {
    const room = fakeRoom('CHO_DON');
    Phong.findByPk.mockResolvedValue(room);
    await roomService.changeStatus(1, 'CHO_DON');
    expect(room.update).not.toHaveBeenCalled();
  });

  test('phòng không tồn tại', async () => {
    Phong.findByPk.mockResolvedValue(null);
    await expect(roomService.changeStatus(99, 'SAN_SANG')).rejects.toMatchObject({ code: 'ROOM_NOT_FOUND', status: 404 });
  });
});
