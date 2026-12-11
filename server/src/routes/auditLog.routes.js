// Người phụ trách: Lữ Chiến Tấn Sang
// Route module auditLog – gắn tại /api/audit-logs. Chỉ có API đọc.

const express = require('express');
const { auth } = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const schema = require('../validators/auditLog.schema');
const controller = require('../controllers/auditLog.controller');
const { CN, ACTION } = require('../constants/permissions');

const router = express.Router();

router.get('/', auth, can(CN.NHAT_KY, ACTION.XEM), validate(schema.list, 'query'), controller.list);
router.get('/export', auth, can(CN.NHAT_KY, ACTION.XUAT), validate(schema.list, 'query'), controller.exportCsv);
router.get('/:id', auth, can(CN.NHAT_KY, ACTION.XEM), validate(schema.idParam, 'params'), controller.detail);

module.exports = router;
