// Người phụ trách: Lữ Chiến Tấn Sang
// Route module moderation – gắn tại /api/moderation.

const express = require('express');
const { auth } = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const schema = require('../validators/moderation.schema');
const controller = require('../controllers/moderation.controller');
const { CN, ACTION } = require('../constants/permissions');

const router = express.Router();
const idParam = validate(schema.idParam, 'params');

// UC25 – Kiểm duyệt homestay
router.get(
  '/homestays',
  auth,
  can(CN.KIEM_DUYET_HOMESTAY, ACTION.XEM),
  validate(schema.listHomestays, 'query'),
  controller.listHomestays,
);
router.get('/homestays/:id', auth, can(CN.KIEM_DUYET_HOMESTAY, ACTION.XEM), idParam, controller.getHomestay);
router.post(
  '/homestays/:id/approve',
  auth,
  can(CN.KIEM_DUYET_HOMESTAY, ACTION.DUYET),
  idParam,
  validate(schema.approveHomestay),
  controller.approveHomestay,
);
router.post(
  '/homestays/:id/reject',
  auth,
  can(CN.KIEM_DUYET_HOMESTAY, ACTION.DUYET),
  idParam,
  validate(schema.rejectHomestay),
  controller.rejectHomestay,
);

// UC26 – Quản lý đánh giá
router.get(
  '/reviews',
  auth,
  can(CN.QUAN_LY_DANH_GIA, ACTION.XEM),
  validate(schema.listReviews, 'query'),
  controller.listReviews,
);
router.patch(
  '/reviews/:id/visibility',
  auth,
  can(CN.QUAN_LY_DANH_GIA, ACTION.SUA),
  idParam,
  validate(schema.reviewVisibility),
  controller.setReviewVisibility,
);
router.delete(
  '/reviews/:id',
  auth,
  can(CN.QUAN_LY_DANH_GIA, ACTION.XOA),
  idParam,
  validate(schema.deleteReview),
  controller.deleteReview,
);

module.exports = router;
