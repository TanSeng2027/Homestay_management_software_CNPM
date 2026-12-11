// Người phụ trách: Lữ Chiến Tấn Sang
// Route module role – gắn tại /api/roles.

const express = require('express');
const { auth } = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const schema = require('../validators/role.schema');
const controller = require('../controllers/role.controller');
const { CN, ACTION } = require('../constants/permissions');

const router = express.Router();

// Danh sách vai trò: cần cho MH05 và bộ lọc vai trò ở MH04
router.get('/', auth, can.any([CN.PHAN_QUYEN, ACTION.XEM], [CN.TAI_KHOAN, ACTION.XEM]), controller.list);

router.get(
  '/:id/permissions',
  auth,
  can(CN.PHAN_QUYEN, ACTION.XEM),
  validate(schema.idParam, 'params'),
  controller.getPermissions,
);
router.put(
  '/:id/permissions',
  auth,
  can(CN.PHAN_QUYEN, ACTION.SUA),
  validate(schema.idParam, 'params'),
  validate(schema.updatePermissions),
  controller.updatePermissions,
);

module.exports = router;
