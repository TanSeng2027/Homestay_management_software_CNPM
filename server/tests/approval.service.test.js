// Kiểm thử approvalService: tạo yêu cầu, gộp yêu cầu trùng, duyệt/từ chối/trả về và gọi handler.
jest.mock('../src/config/db', () => ({ transaction: jest.fn((fn) => fn({ id: 'tx', LOCK: { UPDATE: 'UPDATE' } })) }), { virtual: true });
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
jest.mock('../src/models', () => {
  const store = [];
  const wrap = (row) => {
    const inst = { ...row };
    inst.update = jest.fn(async (v) => Object.assign(inst, v));
    inst.toJSON = () => ({ ...inst });
    return inst;
  };
  return {
    __store: store,
    NhanVien: { findAll: jest.fn(async () => []) },
    YeuCauPheDuyet: {
      findOne: jest.fn(async ({ where }) => store.find((r) => Object.entries(where).every(([k, v]) => r[k] === v)) || null),
      create: jest.fn(async (row) => {
        const inst = wrap({ MaYC: store.length + 1, ...row });
        store.push(inst);
        return inst;
      }),
      findByPk: jest.fn(async (id) => store.find((r) => r.MaYC === Number(id)) || null),
    },
  };
});

const models = require('../src/models');
const approvalService = require('../src/services/approval.service');

const QUAN_LY = { maND: 2 };
const base = { loai: 'HOAN_TIEN', maThamChieu: 'DP000001', soTien: 600000, lyDo: 'Khách hủy sớm', nguoiDeXuat: 10 };

beforeEach(() => {
  models.__store.length = 0;
  jest.clearAllMocks();
});

test('tạo yêu cầu trả về maYC và ghi lịch sử đề xuất', async () => {
  const yc = await approvalService.create(base, { id: 'tx' });
  expect(yc).toMatchObject({ maYC: 1, TrangThai: 'CHO_DUYET', MaThamChieu: 'DP000001' });
  expect(yc.LichSu[0]).toMatchObject({ hanhDong: 'DE_XUAT', nguoi: 10 });
});

test('cùng loại, cùng tham chiếu đang chờ thì cập nhật chứ không tạo mới', async () => {
  await approvalService.create(base);
  const again = await approvalService.create({ ...base, soTien: 500000 });
  expect(again.maYC).toBe(1);
  expect(models.__store).toHaveLength(1);
  expect(models.__store[0].SoTien).toBe(500000);
});

test('loại không hợp lệ hoặc thiếu lý do bị chặn', async () => {
  await expect(approvalService.create({ ...base, loai: 'LUNG_TUNG' })).rejects.toMatchObject({ code: 'APPROVAL_INVALID_TYPE' });
  await expect(approvalService.create({ ...base, lyDo: '' })).rejects.toMatchObject({ code: 'APPROVAL_REASON_REQUIRED' });
});

test('duyệt gọi handler onApproved trong cùng transaction', async () => {
  const handler = jest.fn();
  approvalService.onApproved('DEN_BU', handler);
  const yc = await approvalService.create({ ...base, loai: 'DEN_BU', maThamChieu: 7 });
  await approvalService.decide(yc.maYC, 'approve', '', QUAN_LY);
  expect(handler).toHaveBeenCalledWith(expect.objectContaining({ maYC: 1, loai: 'DEN_BU', maThamChieu: '7', trangThai: 'DA_DUYET', nguoiDuyet: 2 }), expect.objectContaining({ id: 'tx' }));
});

test('từ chối gọi onRejected, trả về thì không gọi handler nào', async () => {
  const approved = jest.fn();
  const rejected = jest.fn();
  approvalService.onApproved('GIAM_GIA', approved);
  approvalService.onRejected('GIAM_GIA', rejected);
  const a = await approvalService.create({ ...base, loai: 'GIAM_GIA', maThamChieu: 'HD000001' });
  await approvalService.decide(a.maYC, 'reject', 'Giảm quá nhiều', QUAN_LY);
  expect(rejected).toHaveBeenCalledWith(expect.objectContaining({ yKien: 'Giảm quá nhiều' }), expect.anything());
  const b = await approvalService.create({ ...base, loai: 'GIAM_GIA', maThamChieu: 'HD000002' });
  await approvalService.decide(b.maYC, 'return', 'Bổ sung lý do', QUAN_LY);
  expect(models.__store[1].TrangThai).toBe('TRA_VE');
  expect(approved).not.toHaveBeenCalled();
  expect(rejected).toHaveBeenCalledTimes(1);
});

test('từ chối hoặc trả về phải có ý kiến', async () => {
  const yc = await approvalService.create(base);
  await expect(approvalService.decide(yc.maYC, 'reject', '  ', QUAN_LY)).rejects.toMatchObject({ code: 'APPROVAL_COMMENT_REQUIRED' });
  await expect(approvalService.decide(yc.maYC, 'return', null, QUAN_LY)).rejects.toMatchObject({ code: 'APPROVAL_COMMENT_REQUIRED' });
});

test('không tự duyệt và không duyệt hai lần', async () => {
  const yc = await approvalService.create(base);
  await expect(approvalService.decide(yc.maYC, 'approve', '', { maND: 10 })).rejects.toMatchObject({ code: 'APPROVAL_SELF' });
  await approvalService.decide(yc.maYC, 'approve', '', QUAN_LY);
  await expect(approvalService.decide(yc.maYC, 'approve', '', QUAN_LY)).rejects.toMatchObject({ code: 'APPROVAL_ALREADY_DECIDED' });
  expect(models.__store[0].LichSu.map((h) => h.hanhDong)).toEqual(['DE_XUAT', 'DUYET']);
});
