// Người phụ trách: Lữ Chiến Tấn Sang
// Kiểm thử UC04 – quản trị viên không sửa, khóa, mở khóa được tài khoản của quản trị viên khác
// (không cần CSDL: model và service phụ được mock).

jest.mock('../src/models/NguoiDung');
jest.mock('../src/models/VaiTro');
jest.mock('../src/services/auth.service', () => ({}));
jest.mock('../src/services/auditLog.service', () => ({
  log: jest.fn(async () => 1),
  AUDIT_ACTION: { SUA: 'SUA', KHOA: 'KHOA', MO_KHOA: 'MO_KHOA', THEM: 'THEM', DOI_MAT_KHAU: 'DOI_MAT_KHAU' },
}));

const NguoiDung = require('../src/models/NguoiDung');
const VaiTro = require('../src/models/VaiTro');
const userService = require('../src/services/user.service');

const ADMIN_1 = { maND: 'ND000001', hoTen: 'Lữ Chiến Tấn Sang', maVT: 'QTV', trangThai: 'HOAT_DONG' };
const ADMIN_2 = { maND: 'ND000002', hoTen: 'TanSeng', maVT: 'QTV', trangThai: 'HOAT_DONG' };
const LE_TAN = { maND: 'ND000004', hoTen: 'Trần Thị Mai', maVT: 'LT', trangThai: 'HOAT_DONG' };
const actor = { maND: ADMIN_1.maND, ip: '::1' };

const users = { [ADMIN_1.maND]: ADMIN_1, [ADMIN_2.maND]: ADMIN_2, [LE_TAN.maND]: LE_TAN };

beforeEach(() => {
  jest.clearAllMocks();
  NguoiDung.findById.mockImplementation(async (maND) => users[maND] || null);
  NguoiDung.existsBy.mockResolvedValue(false);
  NguoiDung.update.mockResolvedValue(1);
  VaiTro.findById.mockResolvedValue({ maVT: 'LT' });
});

describe('Bảo vệ tài khoản quản trị viên', () => {
  test('không sửa được tài khoản của quản trị viên khác', async () => {
    await expect(userService.update(actor, ADMIN_2.maND, { hoTen: 'Đổi tên' }))
      .rejects.toMatchObject({ code: 'USER_ADMIN_PROTECTED', status: 403 });
    expect(NguoiDung.update).not.toHaveBeenCalled();
  });

  test('không hạ vai trò quản trị viên khác', async () => {
    await expect(userService.update(actor, ADMIN_2.maND, { maVT: 'LT' }))
      .rejects.toMatchObject({ code: 'USER_ADMIN_PROTECTED' });
    expect(NguoiDung.update).not.toHaveBeenCalled();
  });

  test('không khóa, không mở khóa được quản trị viên khác', async () => {
    await expect(userService.lock(actor, ADMIN_2.maND, { lyDo: 'x' }))
      .rejects.toMatchObject({ code: 'USER_ADMIN_PROTECTED' });
    await expect(userService.unlock(actor, ADMIN_2.maND))
      .rejects.toMatchObject({ code: 'USER_ADMIN_PROTECTED' });
    expect(NguoiDung.update).not.toHaveBeenCalled();
  });

  test('không tạo được tài khoản quản trị viên mới', async () => {
    await expect(userService.create(actor, { hoTen: 'Hacker', email: 'x@y.z', soDienThoai: '0900000000', maVT: 'QTV' }))
      .rejects.toMatchObject({ code: 'USER_ADMIN_ROLE_LOCKED', status: 403 });
    expect(NguoiDung.create).not.toHaveBeenCalled();
  });

  test('không nâng tài khoản thường lên quản trị viên', async () => {
    await expect(userService.update(actor, LE_TAN.maND, { maVT: 'QTV' }))
      .rejects.toMatchObject({ code: 'USER_ADMIN_ROLE_LOCKED' });
    expect(NguoiDung.update).not.toHaveBeenCalled();
  });

  test('vẫn sửa được tài khoản của chính mình', async () => {
    await userService.update(actor, ADMIN_1.maND, { hoTen: 'Lữ Chiến Tấn Sang' });
    expect(NguoiDung.update).toHaveBeenCalledWith(ADMIN_1.maND, { hoTen: 'Lữ Chiến Tấn Sang' });
  });

  test('vẫn sửa, khóa được tài khoản không phải quản trị viên', async () => {
    await userService.update(actor, LE_TAN.maND, { hoTen: 'Trần Thị Mai' });
    await userService.lock(actor, LE_TAN.maND, { lyDo: 'Nghỉ việc' });
    expect(NguoiDung.update).toHaveBeenCalledTimes(2);
  });
});
