// Người phụ trách: Lữ Chiến Tấn Sang
// Controller module user: /me (hồ sơ cá nhân) và /users (quản lý tài khoản).

const userService = require('../services/user.service');
const { asyncHandler } = require('../middlewares/errorHandler');
const { getPaging, buildMeta } = require('../utils/pagination');

const actorOf = (req) => ({ ...req.user, ip: req.ip });

// ----- UC03 – Hồ sơ cá nhân -----
const getMe = asyncHandler(async (req, res) => {
  res.json({ data: await userService.getMe(req.user.maND) });
});

const updateMe = asyncHandler(async (req, res) => {
  const data = await userService.updateMe(actorOf(req), req.body);
  res.json({ data, message: 'Đã lưu thay đổi' });
});

const changePassword = asyncHandler(async (req, res) => {
  await userService.changePassword(actorOf(req), req.body);
  res.json({ data: { ok: true }, message: 'Đổi mật khẩu thành công' });
});

// ----- UC04 – Quản lý tài khoản -----
const list = asyncHandler(async (req, res) => {
  const { page, pageSize, limit, offset } = getPaging(req.query);
  const { rows, total } = await userService.list({ ...req.query, limit, offset });
  res.json({ data: rows, meta: buildMeta(page, pageSize, total) });
});

const detail = asyncHandler(async (req, res) => {
  res.json({ data: await userService.detail(req.params.id) });
});

const create = asyncHandler(async (req, res) => {
  const data = await userService.create(actorOf(req), req.body);
  res.status(201).json({ data, message: 'Đã tạo tài khoản' });
});

const update = asyncHandler(async (req, res) => {
  const data = await userService.update(actorOf(req), req.params.id, req.body);
  res.json({ data, message: 'Đã cập nhật tài khoản' });
});

const lock = asyncHandler(async (req, res) => {
  const data = await userService.lock(actorOf(req), req.params.id, req.body);
  res.json({ data, message: 'Đã khóa tài khoản' });
});

const unlock = asyncHandler(async (req, res) => {
  const data = await userService.unlock(actorOf(req), req.params.id);
  res.json({ data, message: 'Đã mở khóa tài khoản' });
});

module.exports = { getMe, updateMe, changePassword, list, detail, create, update, lock, unlock };
