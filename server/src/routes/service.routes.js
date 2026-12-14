// Gắn trong routes/index.js: router.use('/services', require('./service.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/service.schema');
const ctrl = require('../controllers/service.controller');
const { createUploader } = require('../utils/upload');

const upload = createUploader('services');

// Người ghi nhận dịch vụ (lễ tân, phục vụ) và buồng phòng (ghi đồ minibar khi kiểm tra phòng) cần đọc danh mục
// để chọn món dù không quản lý danh mục.
router.get('/', auth, can.any([P.DANH_MUC_DICH_VU, 'XEM'], [P.GHI_NHAN_DICH_VU, 'XEM'], [P.DON_PHONG, 'SUA']), validate(schema.listQuery, 'query'), ctrl.list);
router.post('/', auth, can(P.DANH_MUC_DICH_VU, 'THEM'), validate(schema.create), ctrl.create);
router.put('/:id', auth, can(P.DANH_MUC_DICH_VU, 'SUA'), validate(schema.update), ctrl.update);
router.post('/:id/image', auth, can(P.DANH_MUC_DICH_VU, 'SUA'), upload.single('hinhAnh'), ctrl.uploadImage);

module.exports = router;
