// Gắn trong routes/index.js: router.use('/payments', require('./payment.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/payment.schema');
const ctrl = require('../controllers/payment.controller');

router.get('/', auth, can(P.THANH_TOAN, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.get('/deposit/:maDP', auth, can(P.THANH_TOAN, 'XEM'), ctrl.depositInfo);
router.post('/', auth, can(P.THANH_TOAN, 'THEM'), validate(schema.create), ctrl.create);

module.exports = router;
