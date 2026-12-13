// Gắn trong routes/index.js: router.use('/invoices', require('./invoice.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/invoice.schema');
const ctrl = require('../controllers/invoice.controller');

router.get('/', auth, can(P.HOA_DON, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.get('/:id', auth, can(P.HOA_DON, 'XEM'), ctrl.detail);
router.get('/:id/pdf', auth, can(P.HOA_DON, 'XUAT'), ctrl.pdf);

module.exports = router;
