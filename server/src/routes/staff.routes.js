// Dùng các tiền tố /staff, /shifts, /shift-assignments, /attendance nên khai báo đường dẫn đầy đủ.
// Gắn trong routes/index.js: router.use('/', require('./staff.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/staff.schema');
const ctrl = require('../controllers/staff.controller');

router.get('/staff', auth, can(P.NHAN_SU, 'XEM'), validate(schema.staffQuery, 'query'), ctrl.listStaff);
router.post('/staff', auth, can(P.NHAN_SU, 'THEM'), validate(schema.createStaff), ctrl.createStaff);
router.put('/staff/:id', auth, can(P.NHAN_SU, 'SUA'), validate(schema.updateStaff), ctrl.updateStaff);

router.get('/shifts', auth, ctrl.listShifts);
router.get('/shift-assignments', auth, can(P.NHAN_SU, 'XEM'), validate(schema.scheduleQuery, 'query'), ctrl.schedule);
router.post('/shift-assignments', auth, can(P.NHAN_SU, 'THEM'), validate(schema.assign), ctrl.assign);
router.post('/shift-assignments/copy-week', auth, can(P.NHAN_SU, 'THEM'), validate(schema.copyWeek), ctrl.copyWeek);
router.delete('/shift-assignments/:id', auth, can(P.NHAN_SU, 'XOA'), ctrl.unassign);

// Mọi nhân viên: chấm công của chính mình (MH42)
router.post('/attendance/check-in', auth, can(P.CHAM_CONG, 'THEM'), ctrl.checkIn);
router.post('/attendance/check-out', auth, can(P.CHAM_CONG, 'THEM'), ctrl.checkOut);
router.get('/attendance/me', auth, can(P.CHAM_CONG, 'XEM'), validate(schema.myQuery, 'query'), ctrl.mine);
router.post('/attendance/shift-change', auth, can(P.CHAM_CONG, 'THEM'), validate(schema.shiftChange), ctrl.shiftChange);
router.get('/attendance', auth, can(P.NHAN_SU, 'XEM'), validate(schema.reportQuery, 'query'), ctrl.report);

module.exports = router;
