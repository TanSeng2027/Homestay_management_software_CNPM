// Gắn trong routes/index.js: router.use('/customers', require('./customer.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/customer.schema');
const ctrl = require('../controllers/customer.controller');

router.get('/', auth, can(P.QUAN_LY_KHACH_HANG, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.get('/:id', auth, can(P.QUAN_LY_KHACH_HANG, 'XEM'), ctrl.detail);
router.put('/:id', auth, can(P.QUAN_LY_KHACH_HANG, 'SUA'), validate(schema.update), ctrl.update);

module.exports = router;
