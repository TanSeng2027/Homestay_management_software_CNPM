// Gắn trong routes/index.js: router.use('/handovers', require('./handover.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/handover.schema');
const ctrl = require('../controllers/handover.controller');

router.get('/summary', auth, can(P.GIAO_CA, 'XEM'), validate(schema.summaryQuery, 'query'), ctrl.summary);
router.get('/pending', auth, can(P.GIAO_CA, 'XEM'), ctrl.pending);
router.get('/', auth, can(P.GIAO_CA, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.post('/', auth, can(P.GIAO_CA, 'THEM'), validate(schema.create), ctrl.create);
router.post('/:id/accept', auth, can(P.GIAO_CA, 'SUA'), validate(schema.respond), ctrl.accept);
router.post('/:id/report', auth, can(P.GIAO_CA, 'SUA'), validate(schema.respond), ctrl.report);

module.exports = router;
