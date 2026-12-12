// Gắn trong routes/index.js: router.use('/bookings', require('./booking.routes'));
// GET /bookings/:id/review-eligibility thuộc module review của Trọng.
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/booking.schema');
const ctrl = require('../controllers/booking.controller');

// Đặt các đường dẫn cố định trước /:id
router.get('/mine', auth, can(P.DAT_PHONG, 'XEM'), validate(schema.mineQuery, 'query'), ctrl.mine);
router.get('/cancel-reasons', auth, can(P.DAT_PHONG, 'XEM'), ctrl.cancelReasons);
router.get('/', auth, can(P.XAC_NHAN_DAT_PHONG, 'XEM'), validate(schema.listQuery, 'query'), ctrl.list);
router.post('/', auth, can(P.DAT_PHONG, 'THEM'), validate(schema.create), ctrl.create);

router.get('/:id', auth, can(P.DAT_PHONG, 'XEM'), ctrl.detail);
router.get('/:id/availability-check', auth, can(P.XAC_NHAN_DAT_PHONG, 'XEM'), ctrl.availabilityCheck);
router.post('/:id/confirm', auth, can(P.XAC_NHAN_DAT_PHONG, 'DUYET'), ctrl.confirm);
router.post('/:id/reject', auth, can(P.XAC_NHAN_DAT_PHONG, 'DUYET'), validate(schema.reject), ctrl.reject);
router.put('/:id/room', auth, can(P.XAC_NHAN_DAT_PHONG, 'SUA'), validate(schema.changeRoom), ctrl.changeRoom);
router.put('/:id/note', auth, can(P.XAC_NHAN_DAT_PHONG, 'SUA'), validate(schema.note), ctrl.updateNote);
router.get('/:id/cancel-preview', auth, can(P.DAT_PHONG, 'XEM'), ctrl.cancelPreview);
router.post('/:id/cancel', auth, can(P.DAT_PHONG, 'SUA'), validate(schema.cancel), ctrl.cancel);

module.exports = router;
