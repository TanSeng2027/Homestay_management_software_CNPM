// Người phụ trách: Lữ Chiến Tấn Sang
// Controller module role: danh sách vai trò, ma trận phân quyền.

const roleService = require('../services/role.service');
const { asyncHandler } = require('../middlewares/errorHandler');

const list = asyncHandler(async (req, res) => {
  res.json({ data: await roleService.listRoles() });
});

const getPermissions = asyncHandler(async (req, res) => {
  res.json({ data: await roleService.getRolePermissions(req.params.id) });
});

const updatePermissions = asyncHandler(async (req, res) => {
  const data = await roleService.updateRolePermissions(req.params.id, req.body.quyen, {
    maND: req.user.maND,
    ip: req.ip,
  });
  res.json({ data, message: 'Đã lưu phân quyền' });
});

module.exports = { list, getPermissions, updatePermissions };
