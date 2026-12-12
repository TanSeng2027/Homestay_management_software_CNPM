// Gắn trong routes/index.js: router.use('/stays', require('./stay.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/stay.schema');
const ctrl = require('../controllers/stay.controller');
const housekeepingCtrl = require('../controllers/housekeeping.controller');

// Đường dẫn cố định đặt trước /:id
router.get('/today', auth, can(P.NHAN_PHONG, 'XEM'), validate(schema.todayQuery, 'query'), ctrl.today);
router.get('/active', auth, can(P.GHI_NHAN_DICH_VU, 'XEM'), validate(schema.activeQuery, 'query'), ctrl.active);
router.get('/room-suggestions', auth, can(P.NHAN_PHONG, 'XEM'), validate(schema.suggestionQuery, 'query'), ctrl.roomSuggestions);
router.get('/service-usages', auth, can(P.GHI_NHAN_DICH_VU, 'XEM'), validate(schema.usageQuery, 'query'), ctrl.listUsages);
router.put('/service-usages/:maSD', auth, can(P.GHI_NHAN_DICH_VU, 'SUA'), validate(schema.updateUsage), ctrl.updateUsage);
router.delete('/service-usages/:maSD', auth, can(P.GHI_NHAN_DICH_VU, 'XOA'), ctrl.cancelUsage);

router.post('/', auth, can(P.NHAN_PHONG, 'THEM'), validate(schema.checkIn), ctrl.checkIn);
router.get('/:id', auth, can(P.NHAN_PHONG, 'XEM'), ctrl.detail);
router.post('/:id/services', auth, can(P.GHI_NHAN_DICH_VU, 'THEM'), validate(schema.recordServices), ctrl.recordServices);
// UC18: lễ tân gửi yêu cầu kiểm tra phòng cho Buồng phòng khi khách trả
router.post('/:id/inspection-request', auth, can(P.TRA_PHONG, 'THEM'), housekeepingCtrl.requestInspection);

module.exports = router;
