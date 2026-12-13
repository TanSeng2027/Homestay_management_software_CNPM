// Gắn trong routes/index.js: router.use('/housekeeping', require('./housekeeping.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/housekeeping.schema');
const ctrl = require('../controllers/housekeeping.controller');
const { createUploader } = require('../utils/upload');

const upload = createUploader('housekeeping');

// Form multipart gửi mảng dạng chuỗi JSON; đổi lại thành mảng trước khi validate
const parseJsonFields = (fields) => (req, res, next) => {
  fields.forEach((f) => {
    if (typeof req.body[f] === 'string' && req.body[f]) {
      try {
        req.body[f] = JSON.parse(req.body[f]);
      } catch {
        // để validate báo lỗi định dạng
      }
    }
  });
  next();
};

router.get('/tasks', auth, can(P.DON_PHONG, 'XEM'), ctrl.tasks);
router.post('/:maPhong/start', auth, can(P.DON_PHONG, 'SUA'), ctrl.start);
router.post(
  '/:maPhong/finish',
  auth,
  can(P.DON_PHONG, 'SUA'),
  upload.array('hinhAnh', 5),
  parseJsonFields(['checklist', 'minibar']),
  validate(schema.finish),
  ctrl.finish,
);

module.exports = router;
