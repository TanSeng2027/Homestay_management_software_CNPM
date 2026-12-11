// Người phụ trách: Lữ Chiến Tấn Sang
// Kiểm thử UC02 – đăng nhập và khóa tạm khi nhập sai (không cần CSDL: model và service phụ được mock).

jest.mock('../src/models/NguoiDung');
jest.mock('../src/services/param.service', () => ({
  get: jest.fn(async (ma, def) => ({ TS_TK01: 8 }[ma] ?? def)),
  getMany: jest.fn(async () => ({ TS_TK02: 5, TS_TK03: 15, TS_TK04: 10, TS_TK05: 45 })),
}));
jest.mock('../src/services/role.service', () => ({
  getPermissionList: jest.fn(async () => [{ maCN: 'CN01', xem: true }]),
}));
jest.mock('../src/services/auditLog.service', () => ({
  log: jest.fn(async () => 1),
  AUDIT_ACTION: { DANG_NHAP: 'DANG_NHAP', DANG_KY: 'DANG_KY', DOI_MAT_KHAU: 'DOI_MAT_KHAU' },
}));

const bcrypt = require('bcryptjs');
const NguoiDung = require('../src/models/NguoiDung');
const authService = require('../src/services/auth.service');

const PASSWORD = 'Matkhau@123';
const HASH = bcrypt.hashSync(PASSWORD, 4);

function makeUser(overrides = {}) {
  return {
    maND: 'ND000001',
    hoTen: 'Lữ Chiến Tấn Sang',
    email: 'admin@gocnho.local',
    soDienThoai: '0909000001',
    maVT: 'QTV',
    tenVT: 'Quản trị viên',
    laNhanVien: 1,
    trangThai: 'HOAT_DONG',
    matKhau: HASH,
    soLanSai: 0,
    khoaDen: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  NguoiDung.update.mockResolvedValue(1);
});

describe('authService.login', () => {
  test('đăng nhập đúng: trả token, quyền và reset số lần sai', async () => {
    NguoiDung.findAuthByEmail.mockResolvedValue(makeUser({ soLanSai: 2 }));

    const result = await authService.login({ email: 'admin@gocnho.local', matKhau: PASSWORD });

    expect(result.token).toEqual(expect.any(String));
    expect(result.user).toMatchObject({ maND: 'ND000001', maVT: 'QTV' });
    expect(result.user.matKhau).toBeUndefined();
    expect(result.quyen).toHaveLength(1);
    expect(NguoiDung.update).toHaveBeenCalledWith(
      'ND000001',
      expect.objectContaining({ soLanSai: 0, khoaDen: null }),
    );
  });

  test('sai mật khẩu lần 1: báo còn 4 lần thử', async () => {
    NguoiDung.findAuthByEmail.mockResolvedValue(makeUser());

    await expect(authService.login({ email: 'admin@gocnho.local', matKhau: 'sai' })).rejects.toMatchObject({
      code: 'AUTH_INVALID_CREDENTIALS',
      details: { soLanConLai: 4 },
    });
    expect(NguoiDung.update).toHaveBeenCalledWith('ND000001', { soLanSai: 1 });
  });

  test('sai lần thứ 5: khóa tạm 15 phút', async () => {
    NguoiDung.findAuthByEmail.mockResolvedValue(makeUser({ soLanSai: 4 }));

    await expect(authService.login({ email: 'admin@gocnho.local', matKhau: 'sai' })).rejects.toMatchObject({
      code: 'AUTH_ACCOUNT_TEMP_LOCKED',
      status: 423,
    });
    const [, fields] = NguoiDung.update.mock.calls[0];
    expect(fields.soLanSai).toBe(0);
    expect(fields.khoaDen.getTime()).toBeGreaterThan(Date.now() + 14 * 60000);
  });

  test('đang bị khóa tạm: từ chối kể cả khi mật khẩu đúng', async () => {
    NguoiDung.findAuthByEmail.mockResolvedValue(makeUser({ khoaDen: new Date(Date.now() + 10 * 60000) }));

    await expect(authService.login({ email: 'admin@gocnho.local', matKhau: PASSWORD })).rejects.toMatchObject({
      code: 'AUTH_ACCOUNT_TEMP_LOCKED',
    });
    expect(NguoiDung.update).not.toHaveBeenCalled();
  });

  test('tài khoản bị Quản trị viên khóa', async () => {
    NguoiDung.findAuthByEmail.mockResolvedValue(makeUser({ trangThai: 'DA_KHOA' }));

    await expect(authService.login({ email: 'admin@gocnho.local', matKhau: PASSWORD })).rejects.toMatchObject({
      code: 'AUTH_ACCOUNT_LOCKED',
    });
  });

  test('email không tồn tại: báo lỗi chung, không tiết lộ', async () => {
    NguoiDung.findAuthByEmail.mockResolvedValue(null);

    await expect(authService.login({ email: 'khong-co@gocnho.local', matKhau: PASSWORD })).rejects.toMatchObject({
      code: 'AUTH_INVALID_CREDENTIALS',
    });
  });
});

describe('authService.register', () => {
  test('email đã đăng ký: lỗi theo ô email', async () => {
    NguoiDung.existsBy.mockImplementation(async (col) => col === 'email');

    await expect(
      authService.register({ hoTen: 'Nguyễn Văn A', email: 'khach@gocnho.local', soDienThoai: '0901234567', matKhau: PASSWORD }),
    ).rejects.toMatchObject({
      code: 'AUTH_EMAIL_EXISTS',
      details: [{ field: 'email', message: 'Email này đã được đăng ký' }],
    });
  });

  test('mật khẩu ngắn hơn TS_TK01', async () => {
    await expect(
      authService.register({ hoTen: 'Nguyễn Văn A', email: 'moi@gocnho.local', soDienThoai: '0901234567', matKhau: 'abc123' }),
    ).rejects.toMatchObject({ code: 'AUTH_PASSWORD_TOO_SHORT' });
  });
});
