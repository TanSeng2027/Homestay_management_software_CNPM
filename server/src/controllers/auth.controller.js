// Người phụ trách: Lữ Chiến Tấn Sang
// Controller module auth. Controller chỉ nhận request, gọi service, trả JSON { data }.

const authService = require('../services/auth.service');
const { asyncHandler } = require('../middlewares/errorHandler');

const register = asyncHandler(async (req, res) => {
  const user = await authService.register(req.body, { ip: req.ip });
  res.status(201).json({ data: user, message: 'Đăng ký thành công, mời bạn đăng nhập' });
});

const login = asyncHandler(async (req, res) => {
  const session = await authService.login(req.body, { ip: req.ip });
  res.json({ data: session });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  res.json({ data: result, message: `Đã gửi mã tới ${result.emailAn}` });
});

const verifyResetCode = asyncHandler(async (req, res) => {
  res.json({ data: await authService.verifyResetCode(req.body) });
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body, { ip: req.ip });
  res.json({ data: { ok: true }, message: 'Mật khẩu đã được đổi' });
});

module.exports = { register, login, forgotPassword, verifyResetCode, resetPassword };
