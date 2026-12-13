// UC16 Trả phòng. Cùng tiền tố /stays với stay.routes nhưng tách file cho gọn.
// Gắn trong routes/index.js: router.use('/stays', require('./checkout.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/checkout.schema');
const ctrl = require('../controllers/checkout.controller');

router.get('/:id/bill-preview', auth, can(P.TRA_PHONG, 'XEM'), validate(schema.preview, 'query'), ctrl.billPreview);
router.post('/:id/invoice', auth, can(P.TRA_PHONG, 'THEM'), validate(schema.createInvoice), ctrl.createInvoice);
router.post('/:id/checkout', auth, can(P.TRA_PHONG, 'SUA'), ctrl.checkout);
router.get('/:id/checkout-summary', auth, can(P.TRA_PHONG, 'XEM'), ctrl.summary);
router.put('/:id/nights', auth, can(P.TRA_PHONG, 'SUA'), validate(schema.nights), ctrl.updateNights);
router.post('/:id/late-checkout', auth, can(P.TRA_PHONG, 'SUA'), validate(schema.lateCheckout), ctrl.lateCheckout);
router.post('/:id/cancel-checkout', auth, can(P.TRA_PHONG, 'SUA'), ctrl.cancelCheckout);

module.exports = router;
