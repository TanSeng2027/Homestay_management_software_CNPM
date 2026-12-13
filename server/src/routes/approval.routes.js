// Gắn trong routes/index.js: router.use('/approvals', require('./approval.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/approval.schema');
const ctrl = require('../controllers/approval.controller');

router.get('/', auth, can(P.PHE_DUYET, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.post('/', auth, can(P.PHE_DUYET, 'THEM'), validate(schema.create), ctrl.create);
router.get('/:id', auth, can(P.PHE_DUYET, 'XEM'), ctrl.detail);
router.post('/:id/approve', auth, can(P.PHE_DUYET, 'DUYET'), validate(schema.decide), ctrl.approve);
router.post('/:id/reject', auth, can(P.PHE_DUYET, 'DUYET'), validate(schema.decide), ctrl.reject);
router.post('/:id/return', auth, can(P.PHE_DUYET, 'DUYET'), validate(schema.decide), ctrl.return);

module.exports = router;
