// Người phụ trách: Lữ Chiến Tấn Sang
// Route module param – gắn tại /api/params.

const express = require('express');
const { auth } = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const schema = require('../validators/param.schema');
const controller = require('../controllers/param.controller');
const { CN, ACTION } = require('../constants/permissions');

const router = express.Router();

router.get('/public', controller.listPublic);
router.get('/', auth, can(CN.THAM_SO, ACTION.XEM), controller.list);
router.put(
  '/:id',
  auth,
  can(CN.THAM_SO, ACTION.SUA),
  validate(schema.idParam, 'params'),
  validate(schema.update),
  controller.update,
);

module.exports = router;
