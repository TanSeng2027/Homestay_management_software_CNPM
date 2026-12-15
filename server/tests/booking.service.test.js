// Kiểm thử bookingService: tính tiền đơn, tạo đơn (web và tại quầy), hủy đơn và tính tiền hoàn.
// Model và các module của người khác được giả lập nên không cần CSDL.
jest.mock(
  '../src/config/db',
  () => ({
    transaction: jest.fn((fn) => fn({ id: 'tx', LOCK: { UPDATE: 'UPDATE' } })),
    query: jest.fn(async () => [{ n: 0 }]), // đếm đánh giá của đơn (chi tiết đơn)
  }),
  { virtual: true },
);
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
jest.mock('../src/services/param.service', () => ({ get: jest.fn(async (code) => ({ TS_DP01: 50, TS_DP02: 24 })[code]) }), { virtual: true });
jest.mock('../src/utils/codeGenerator', () => ({ generate: jest.fn(async () => 'DP000001') }), { virtual: true });
jest.mock('../src/services/approval.service', () => ({ create: jest.fn(async () => ({ maYC: 1 })), onApproved: jest.fn(), onRejected: jest.fn() }), { virtual: true });
jest.mock(
  '../src/services/payment.service',
  () => ({ recordTransaction: jest.fn(), getPaidDeposit: jest.fn(async () => 0), listTransactions: jest.fn(async () => []) }),
  { virtual: true },
);
jest.mock('../src/services/customer.service', () => ({
  findOrCreateForUser: jest.fn(async () => ({ MaKH: 'KH000001' })),
  findOrCreateWalkIn: jest.fn(async () => ({ MaKH: 'KH000002' })),
  findByUser: jest.fn(async () => ({ MaKH: 'KH000001' })),
}));
jest.mock('../src/models', () => ({
  DatPhong: { findByPk: jest.fn(), create: jest.fn(), count: jest.fn(async () => 0), findAll: jest.fn(async () => []) },
  Phong: { findByPk: jest.fn() },
  KhachHang: {},
  LoaiPhong: {},
  Homestay: {},
  LyDoHuy: { findByPk: jest.fn(async () => ({ MaLyDo: 1, TenLyDo: 'Thay đổi kế hoạch' })) },
}));

const { DatPhong, Phong } = require('../src/models');
const paymentService = require('../src/services/payment.service');
const approvalService = require('../src/services/approval.service');
const bookingService = require('../src/services/booking.service');
const { today, addDays } = require('../src/utils/date');

const KHACH = { maND: 10, vaiTro: 'KHACH_HANG' };
const LE_TAN = { maND: 3, vaiTro: 'LE_TAN' };

function fakeRoom(overrides = {}) {
  return { MaPhong: 1, SoPhong: 'P101', SucChua: 2, GiaPhong: 600000, MaTT: 'SAN_SANG', homestay: { TrangThaiDuyet: 'DA_DUYET', GioNhanPhong: '14:00' }, ...overrides };
}

function fakeBooking(overrides = {}) {
  const b = {
    MaDP: 'DP000001',
    MaKH: 'KH000001',
    MaPhong: 1,
    NgayNhan: addDays(today(), 10),
    NgayTra: addDays(today(), 12),
    MaTT: 'DA_XAC_NHAN',
    ...overrides,
  };
  b.update = jest.fn(async (v) => Object.assign(b, v));
  b.toJSON = () => ({ ...b });
  return b;
}

beforeEach(() => {
  jest.clearAllMocks();
  DatPhong.count.mockResolvedValue(0);
  DatPhong.create.mockImplementation(async (row) => ({ ...row, toJSON: () => row }));
  // getBookingDetail sau khi tạo đơn
  DatPhong.findByPk.mockImplementation(async (maDP) => fakeBooking({ MaDP: maDP, phong: fakeRoom() }));
});

describe('calcBookingAmounts', () => {
  test('2 đêm × 600.000 đ, cọc 50%', () => {
    expect(bookingService.calcBookingAmounts({ ngayNhan: '2026-10-08', ngayTra: '2026-10-10', donGia: 600000, tyLeCoc: 50 })).toEqual({
      soDem: 2,
      tongTienPhong: 1200000,
      tienCoc: 600000,
    });
  });

  test('cọc làm tròn lên tới 1.000 đ', () => {
    expect(bookingService.calcBookingAmounts({ ngayNhan: '2026-10-08', ngayTra: '2026-10-09', donGia: 333333, tyLeCoc: 50 }).tienCoc).toBe(167000);
  });

  test('cọc không vượt tổng tiền phòng', () => {
    expect(bookingService.calcBookingAmounts({ ngayNhan: '2026-10-08', ngayTra: '2026-10-09', donGia: 450500, tyLeCoc: 100 }).tienCoc).toBe(450500);
  });
});

describe('assertGuests và assertTransition', () => {
  test('trẻ em cũng tính vào sức chứa', () => {
    expect(() => bookingService.assertGuests({ soNguoiLon: 2, soTreEm: 1, sucChua: 2 })).toThrow('Tổng số khách vượt sức chứa phòng (tối đa 2)');
    expect(() => bookingService.assertGuests({ soNguoiLon: 2, soTreEm: 0, sucChua: 2 })).not.toThrow();
  });

  test('cần ít nhất 1 người lớn', () => {
    expect(() => bookingService.assertGuests({ soNguoiLon: 0, soTreEm: 1, sucChua: 2 })).toThrow('Cần ít nhất 1 người lớn');
  });

  test('chuyển trạng thái đơn', () => {
    expect(() => bookingService.assertTransition('CHO_XAC_NHAN', 'DA_XAC_NHAN')).not.toThrow();
    expect(() => bookingService.assertTransition('DA_XAC_NHAN', 'DANG_O')).not.toThrow();
    expect(() => bookingService.assertTransition('DANG_O', 'HOAN_TAT')).not.toThrow();
    expect(() => bookingService.assertTransition('CHO_XAC_NHAN', 'DANG_O')).toThrow();
    expect(() => bookingService.assertTransition('DA_HUY', 'DA_XAC_NHAN')).toThrow();
  });
});

describe('calcRefund – tính tiền hoàn khi hủy', () => {
  // Nhận phòng 14:00 ngày 10/10/2026 (giờ VN) → hạn hủy miễn phí 14:00 ngày 09/10/2026
  const base = { tienCocDaThu: 600000, ngayNhan: '2026-10-10', gioNhanPhong: '14:00', soGioMienPhi: 24 };

  test('hủy sớm: hoàn 100% cọc', () => {
    const r = bookingService.calcRefund({ ...base, now: new Date('2026-10-05T09:00:00+07:00') });
    expect(r).toMatchObject({ duocHoan: true, tienHoan: 600000 });
    expect(r.hanHuyMienPhi.toISOString()).toBe('2026-10-09T07:00:00.000Z');
  });

  test('hủy đúng hạn chót vẫn được hoàn', () => {
    expect(bookingService.calcRefund({ ...base, now: new Date('2026-10-09T14:00:00+07:00') }).tienHoan).toBe(600000);
  });

  test('hủy trễ 1 phút: không hoàn', () => {
    expect(bookingService.calcRefund({ ...base, now: new Date('2026-10-09T14:01:00+07:00') })).toMatchObject({ duocHoan: false, tienHoan: 0 });
  });

  test('chưa nộp cọc thì tiền hoàn bằng 0', () => {
    expect(bookingService.calcRefund({ ...base, tienCocDaThu: 0, now: new Date('2026-10-01T00:00:00+07:00') }).tienHoan).toBe(0);
  });

  test('tham số số giờ hủy miễn phí thay đổi được (TS_DP02)', () => {
    const r = bookingService.calcRefund({ ...base, soGioMienPhi: 48, now: new Date('2026-10-08T15:00:00+07:00') });
    expect(r.tienHoan).toBe(0);
  });
});

describe('createBooking – tạo đơn', () => {
  const body = () => ({
    maPhong: 1,
    ngayNhan: addDays(today(), 3),
    ngayTra: addDays(today(), 5),
    soNguoiLon: 2,
    khach: { hoTen: 'Nguyễn Văn A', soDienThoai: '0901234567' },
  });

  test('khách đặt trên web: Chờ xác nhận, cọc 50%, chưa ghi giao dịch', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom());
    await bookingService.createBooking(body(), KHACH);
    expect(DatPhong.create).toHaveBeenCalledWith(
      expect.objectContaining({ MaDP: 'DP000001', MaKH: 'KH000001', MaTT: 'CHO_XAC_NHAN', NguonDat: 'WEBSITE', SoDem: 2, TongTienPhong: 1200000, TienCoc: 600000 }),
      expect.anything(),
    );
    expect(paymentService.recordTransaction).not.toHaveBeenCalled();
  });

  test('phòng đã có đơn trùng ngày thì không tạo', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom());
    DatPhong.count.mockResolvedValue(1);
    await expect(bookingService.createBooking(body(), KHACH)).rejects.toMatchObject({ code: 'ROOM_NOT_AVAILABLE' });
    expect(DatPhong.create).not.toHaveBeenCalled();
  });

  test('vượt sức chứa', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom());
    await expect(bookingService.createBooking({ ...body(), soTreEm: 1 }, KHACH)).rejects.toMatchObject({ code: 'BOOKING_OVER_CAPACITY' });
  });

  test('homestay chưa duyệt thì khách không đặt được', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom({ homestay: { TrangThaiDuyet: 'CHO_DUYET' } }));
    await expect(bookingService.createBooking(body(), KHACH)).rejects.toMatchObject({ code: 'HOMESTAY_NOT_APPROVED' });
  });

  test('tại quầy: cọc thấp hơn mức tối thiểu bị chặn', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom());
    const walkIn = { ...body(), khach: { ...body().khach, cccd: '079012345123' }, thuCoc: { soTien: 300000, maPT: 'TIEN_MAT' } };
    await expect(bookingService.createBooking(walkIn, LE_TAN)).rejects.toMatchObject({ code: 'DEPOSIT_TOO_LOW' });
    expect(paymentService.recordTransaction).not.toHaveBeenCalled();
  });

  test('tại quầy: đủ cọc thì đơn được xác nhận và ghi giao dịch trong cùng transaction', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom());
    const walkIn = { ...body(), khach: { ...body().khach, cccd: '079012345123' }, thuCoc: { soTien: 600000, maPT: 'TIEN_MAT' } };
    await bookingService.createBooking(walkIn, LE_TAN);
    expect(DatPhong.create).toHaveBeenCalledWith(expect.objectContaining({ MaKH: 'KH000002', MaTT: 'DA_XAC_NHAN', NguonDat: 'TAI_QUAY' }), expect.anything());
    expect(paymentService.recordTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ maDP: 'DP000001', loai: 'THU_COC', maPT: 'TIEN_MAT', soTien: 600000 }),
      expect.objectContaining({ id: 'tx' }),
    );
  });

  test('tại quầy: thiếu CCCD', async () => {
    Phong.findByPk.mockResolvedValue(fakeRoom());
    await expect(bookingService.createBooking({ ...body(), thuCoc: { soTien: 600000, maPT: 'TIEN_MAT' } }, LE_TAN)).rejects.toMatchObject({
      code: 'CUSTOMER_ID_REQUIRED',
    });
  });
});

describe('cancelBooking – hủy đơn', () => {
  test('hủy sớm: đơn Đã hủy, tạo yêu cầu hoàn tiền cho Quản lý duyệt', async () => {
    const booking = fakeBooking();
    DatPhong.findByPk.mockResolvedValue(booking);
    Phong.findByPk.mockResolvedValue(fakeRoom());
    paymentService.getPaidDeposit.mockResolvedValue(600000);

    const result = await bookingService.cancelBooking('DP000001', { maLyDo: 1 }, KHACH);

    expect(booking.MaTT).toBe('DA_HUY');
    expect(booking.TienHoanDuKien).toBe(600000);
    expect(result).toMatchObject({ tienHoan: 600000, canPheDuyet: true });
    expect(approvalService.create).toHaveBeenCalledWith(
      expect.objectContaining({ loai: 'HOAN_TIEN', maThamChieu: 'DP000001', soTien: 600000, nguoiDeXuat: 10 }),
      expect.objectContaining({ id: 'tx' }),
    );
  });

  test('hủy trong 24 giờ trước nhận phòng: không hoàn, không tạo yêu cầu', async () => {
    const booking = fakeBooking({ NgayNhan: today(), NgayTra: addDays(today(), 1) });
    DatPhong.findByPk.mockResolvedValue(booking);
    Phong.findByPk.mockResolvedValue(fakeRoom());
    paymentService.getPaidDeposit.mockResolvedValue(600000);

    const result = await bookingService.cancelBooking('DP000001', { maLyDo: 1 }, KHACH);
    expect(result.tienHoan).toBe(0);
    expect(approvalService.create).not.toHaveBeenCalled();
  });

  test('đơn đang lưu trú không hủy được', async () => {
    DatPhong.findByPk.mockResolvedValue(fakeBooking({ MaTT: 'DANG_O' }));
    Phong.findByPk.mockResolvedValue(fakeRoom());
    await expect(bookingService.cancelBooking('DP000001', { maLyDo: 1 }, KHACH)).rejects.toMatchObject({ code: 'BOOKING_NOT_CANCELLABLE' });
  });

  test('khách không hủy được đơn của người khác', async () => {
    DatPhong.findByPk.mockResolvedValue(fakeBooking({ MaKH: 'KH000099' }));
    await expect(bookingService.cancelBooking('DP000001', { maLyDo: 1 }, KHACH)).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});
