// Người phụ trách: Nguyễn Đức Trọng
// Kiểm thử UC24 – điều kiện được đánh giá và kiểm tra phiếu (không cần CSDL).

jest.mock('../src/config/db', () => ({
  query: jest.fn(),
  queryOne: jest.fn(),
  transaction: jest.fn(async (fn) => fn({})),
}));
jest.mock('../src/services/param.service', () => ({ get: jest.fn(async (ma, def) => def) }));
jest.mock('../src/services/auditLog.service', () => ({ log: jest.fn(async () => 1), AUDIT_ACTION: { THEM: 'THEM' } }));
jest.mock('../src/utils/codeGenerator', () => ({
  generateCode: jest.fn(async () => 'DG000009'),
  PREFIX: { DANH_GIA: {} },
}));
jest.mock('../src/models/DanhGia');
jest.mock('../src/models/ChiTietDanhGia');
jest.mock('../src/models/TieuChiDanhGia');
jest.mock('../src/models/MucDoHaiLong');

const DanhGia = require('../src/models/DanhGia');
const ChiTietDanhGia = require('../src/models/ChiTietDanhGia');
const TieuChiDanhGia = require('../src/models/TieuChiDanhGia');
const MucDoHaiLong = require('../src/models/MucDoHaiLong');
const reviewService = require('../src/services/review.service');

const { evaluateEligibility, REASON } = reviewService;
const base = { maTTDP: 'HOAN_TAT', ngayTra: '2026-12-01', daDanhGia: false, soNgayHan: 14 };

describe('evaluateEligibility', () => {
  test('đơn hoàn tất, còn hạn -> được đánh giá', () => {
    expect(evaluateEligibility({ ...base, today: '2026-12-15' })).toEqual({
      duocDanhGia: true,
      lyDo: null,
      hanDanhGia: '2026-12-15',
    });
  });
  test('quá 14 ngày -> EXPIRED', () => {
    expect(evaluateEligibility({ ...base, today: '2026-12-16' }).lyDo).toBe(REASON.EXPIRED);
  });
  test('chưa hoàn tất -> NOT_COMPLETED', () => {
    expect(evaluateEligibility({ ...base, maTTDP: 'DANG_O', today: '2026-12-02' }).lyDo).toBe(REASON.NOT_COMPLETED);
  });
  test('đã đánh giá -> ALREADY_REVIEWED', () => {
    expect(evaluateEligibility({ ...base, daDanhGia: true, today: '2026-12-02' }).lyDo).toBe(REASON.ALREADY_REVIEWED);
  });
});

describe('create', () => {
  const user = { maND: 'ND000008' };
  const chiTiet = ['TC01', 'TC02', 'TC03', 'TC04'].map((maTieuChi) => ({ maTieuChi, maMucDo: 'HAI_LONG' }));

  beforeEach(() => {
    jest.clearAllMocks();
    TieuChiDanhGia.findAll.mockResolvedValue(
      ['TC01', 'TC02', 'TC03', 'TC04'].map((ma) => ({ maTieuChi: ma, tenTieuChi: ma })),
    );
    MucDoHaiLong.findAll.mockResolvedValue([{ maMucDo: 'HAI_LONG' }, { maMucDo: 'BINH_THUONG' }]);
    DanhGia.findByBooking.mockResolvedValue(null);
    jest.spyOn(reviewService.repo, 'findCustomerByUser').mockResolvedValue({ maKH: 'KH000001' });
    jest.spyOn(reviewService.repo, 'findBookingOfCustomer').mockResolvedValue({
      maDP: 'DP000001',
      maHomestay: 'HM000001',
      maTTDP: 'HOAN_TAT',
      ngayTra: reviewService.todayVN(),
    });
  });

  test('thiếu tiêu chí -> REVIEW_INVALID_CRITERIA', async () => {
    await expect(
      reviewService.create(user, { maDP: 'DP000001', soSao: 5, chiTiet: chiTiet.slice(0, 3) }),
    ).rejects.toMatchObject({ code: 'REVIEW_INVALID_CRITERIA' });
    expect(DanhGia.create).not.toHaveBeenCalled();
  });

  test('ý kiến quá 1000 ký tự -> VALIDATION_ERROR', async () => {
    await expect(
      reviewService.create(user, { maDP: 'DP000001', soSao: 5, chiTiet, yKien: 'a'.repeat(1001) }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  test('hợp lệ -> ghi DanhGia và 4 dòng chi tiết', async () => {
    const result = await reviewService.create(user, { maDP: 'DP000001', soSao: 5, chiTiet, yKien: ' Tốt ' });
    expect(result).toEqual({ maDG: 'DG000009', maDP: 'DP000001', soSao: 5 });
    expect(DanhGia.create).toHaveBeenCalledWith(
      expect.objectContaining({ maDG: 'DG000009', maKH: 'KH000001', yKien: 'Tốt' }),
      expect.anything(),
    );
    expect(ChiTietDanhGia.createMany).toHaveBeenCalledWith('DG000009', chiTiet, expect.anything());
  });

  test('đơn của người khác -> REVIEW_BOOKING_NOT_FOUND', async () => {
    reviewService.repo.findBookingOfCustomer.mockResolvedValue(null);
    await expect(reviewService.create(user, { maDP: 'DP000001', soSao: 5, chiTiet })).rejects.toMatchObject({
      code: 'REVIEW_BOOKING_NOT_FOUND',
    });
  });

  test('đã có đánh giá -> REVIEW_ALREADY_EXISTS', async () => {
    DanhGia.findByBooking.mockResolvedValue({ maDG: 'DG000001' });
    await expect(reviewService.create(user, { maDP: 'DP000001', soSao: 5, chiTiet })).rejects.toMatchObject({
      code: 'REVIEW_ALREADY_EXISTS',
    });
  });
});
