// Gắn trong routes/index.js: router.use('/homestays', require('./homestay.routes'));
// GET /homestays và GET /homestays/:id (công khai) thuộc module search của Trọng.
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/homestay.schema');
const ctrl = require('../controllers/homestay.controller');
const { createUploader } = require('../utils/upload');

const upload = createUploader('homestays');

router.get('/owner/me', auth, can(P.QUAN_LY_HOMESTAY, 'XEM'), ctrl.listMine);
router.get('/:id/manage', auth, can(P.QUAN_LY_HOMESTAY, 'XEM'), ctrl.getForManage);
router.post('/', auth, can(P.QUAN_LY_HOMESTAY, 'THEM'), validate(schema.create), ctrl.create);
router.put('/:id', auth, can(P.QUAN_LY_HOMESTAY, 'SUA'), validate(schema.update), ctrl.update);
router.post('/:id/images', auth, can(P.QUAN_LY_HOMESTAY, 'SUA'), upload.array('images', 10), ctrl.uploadImages);
router.post('/:id/submit', auth, can(P.QUAN_LY_HOMESTAY, 'SUA'), ctrl.submit);

module.exports = router;
