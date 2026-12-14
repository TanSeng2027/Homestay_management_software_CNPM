// Dùng các tiền tố /supplies, /supply-types, /supply-transactions, /supply-requests.
// Gắn trong routes/index.js: router.use('/', require('./supply.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/supply.schema');
const ctrl = require('../controllers/supply.controller');

router.get('/supply-types', auth, can(P.VAT_TU, 'XEM'), ctrl.types);
router.get('/supplies', auth, can(P.VAT_TU, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.get('/supplies/top-exports', auth, can(P.VAT_TU, 'XEM'), validate(schema.topQuery, 'query'), ctrl.topExports);
router.post('/supplies', auth, can(P.VAT_TU, 'THEM'), validate(schema.create), ctrl.create);
router.put('/supplies/:id', auth, can(P.VAT_TU, 'SUA'), validate(schema.update), ctrl.update);

router.get('/supply-transactions', auth, can(P.VAT_TU, 'XEM'), validate(schema.movementQuery, 'query'), ctrl.movements);
// Nhập kho (mua hàng, ghi nhà cung cấp, đơn giá) chỉ người duyệt vật tư làm; nhân viên gửi đề xuất bổ sung
router.post('/supply-transactions/import', auth, can(P.VAT_TU, 'DUYET'), validate(schema.importStock), ctrl.importStock);
router.post('/supply-transactions/export', auth, can(P.VAT_TU, 'THEM'), validate(schema.exportStock), ctrl.exportStock);

router.get('/supply-requests', auth, can(P.VAT_TU, 'XEM'), validate(schema.requestQuery, 'query'), ctrl.requests);
router.post('/supply-requests', auth, can(P.VAT_TU, 'THEM'), validate(schema.request), ctrl.createRequest);
router.post('/supply-requests/:id/approve', auth, can(P.VAT_TU, 'DUYET'), validate(schema.decide), ctrl.approve);
router.post('/supply-requests/:id/reject', auth, can(P.VAT_TU, 'DUYET'), validate(schema.decide), ctrl.reject);

module.exports = router;
