// Người phụ trách: Lữ Chiến Tấn Sang
// Route module user – gắn tại /api (gồm /api/me và /api/users).

const express = require('express');
const { auth } = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const schema = require('../validators/user.schema');
const controller = require('../controllers/user.controller');
const { CN, ACTION } = require('../constants/permissions');

const router = express.Router();

// UC03 – Hồ sơ cá nhân (mọi người dùng đã đăng nhập)
router.get('/me', auth, controller.getMe);
router.put('/me', auth, validate(schema.updateMe), controller.updateMe);
router.put('/me/password', auth, validate(schema.changePassword), controller.changePassword);

// UC04 – Quản lý tài khoản
router.get('/users', auth, can(CN.TAI_KHOAN, ACTION.XEM), validate(schema.list, 'query'), controller.list);
router.get('/users/:id', auth, can(CN.TAI_KHOAN, ACTION.XEM), validate(schema.idParam, 'params'), controller.detail);
router.post('/users', auth, can(CN.TAI_KHOAN, ACTION.THEM), validate(schema.create), controller.create);
router.put(
  '/users/:id',
  auth,
  can(CN.TAI_KHOAN, ACTION.SUA),
  validate(schema.idParam, 'params'),
  validate(schema.update),
  controller.update,
);
router.patch(
  '/users/:id/lock',
  auth,
  can(CN.TAI_KHOAN, ACTION.SUA),
  validate(schema.idParam, 'params'),
  validate(schema.lock),
  controller.lock,
);
router.patch(
  '/users/:id/unlock',
  auth,
  can(CN.TAI_KHOAN, ACTION.SUA),
  validate(schema.idParam, 'params'),
  controller.unlock,
);

module.exports = router;
