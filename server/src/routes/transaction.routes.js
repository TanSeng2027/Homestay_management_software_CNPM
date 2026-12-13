// Dùng hai tiền tố /transactions và /refunds nên khai báo đường dẫn đầy đủ.
// Gắn trong routes/index.js: router.use('/', require('./transaction.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/transaction.schema');
const ctrl = require('../controllers/transaction.controller');

router.get('/transactions', auth, can(P.GIAO_DICH, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.post('/transactions/reconcile', auth, can(P.GIAO_DICH, 'SUA'), validate(schema.reconcile), ctrl.reconcile);
router.get('/refunds', auth, can(P.GIAO_DICH, 'XEM'), validate(schema.refundQuery, 'query'), ctrl.refunds);
router.post('/refunds', auth, can(P.GIAO_DICH, 'THEM'), validate(schema.refund), ctrl.refund);

module.exports = router;
