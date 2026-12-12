// Module room dùng hai tiền tố /room-types và /rooms nên khai báo đường dẫn đầy đủ.
// Gắn trong routes/index.js: router.use('/', require('./room.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/room.schema');
const ctrl = require('../controllers/room.controller');

router.get('/room-types', auth, can(P.QUAN_LY_PHONG, 'XEM'), ctrl.listRoomTypes);
router.post('/room-types', auth, can(P.QUAN_LY_PHONG, 'THEM'), validate(schema.createRoomType), ctrl.createRoomType);
router.put('/room-types/:id', auth, can(P.QUAN_LY_PHONG, 'SUA'), validate(schema.updateRoomType), ctrl.updateRoomType);
router.delete('/room-types/:id', auth, can(P.QUAN_LY_PHONG, 'XOA'), ctrl.deleteRoomType);

// Công khai: trang chi tiết homestay (MH07) gọi khi khách chưa đăng nhập
router.get('/rooms/availability', validate(schema.availabilityQuery, 'query'), ctrl.availability);
router.get('/rooms/calendar', auth, can(P.QUAN_LY_PHONG, 'XEM'), validate(schema.calendarQuery, 'query'), ctrl.calendar);
router.get('/rooms', auth, can(P.QUAN_LY_PHONG, 'XEM'), validate(schema.roomListQuery, 'query'), ctrl.listRooms);
router.get('/rooms/:id', auth, can(P.QUAN_LY_PHONG, 'XEM'), ctrl.getRoom);
router.post('/rooms', auth, can(P.QUAN_LY_PHONG, 'THEM'), validate(schema.createRoom), ctrl.createRoom);
router.put('/rooms/:id', auth, can(P.QUAN_LY_PHONG, 'SUA'), validate(schema.updateRoom), ctrl.updateRoom);
router.patch('/rooms/:id/status', auth, can(P.QUAN_LY_PHONG, 'SUA'), validate(schema.changeStatus), ctrl.changeStatus);

module.exports = router;
