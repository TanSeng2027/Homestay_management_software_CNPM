// Người phụ trách: Nguyễn Đức Trọng
// Route module review – gắn tại /api/reviews.
// Bảng phân công ghi "GET /bookings/:id/review-eligibility"; vì /bookings là router của Tài nên
// đặt tại /reviews/eligibility/:maDP để không đụng file của Tài (cùng chức năng).

const express = require('express');
const { auth } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const schema = require('../validators/review.schema');
const controller = require('../controllers/review.controller');

const router = express.Router();

// Danh mục tiêu chí + mức độ hài lòng cho phiếu BM05 (công khai)
router.get('/criteria', controller.criteria);

// UC24 – Kiểm tra đơn có được đánh giá không (chỉ chủ đơn)
router.get('/eligibility/:maDP', auth, validate(schema.bookingParam, 'params'), controller.eligibility);

// UC24 – Gửi đánh giá
router.post('/', auth, validate(schema.create), controller.create);

module.exports = router;
