// Người phụ trách: Nguyễn Đức Trọng
// Controller module review: UC24 đánh giá sau lưu trú.

const reviewService = require('../services/review.service');
const { asyncHandler } = require('../middlewares/errorHandler');

// GET /api/reviews/criteria
const criteria = asyncHandler(async (req, res) => {
  res.json({ data: await reviewService.getCriteria() });
});

// GET /api/reviews/eligibility/:maDP
const eligibility = asyncHandler(async (req, res) => {
  res.json({ data: await reviewService.checkEligibility(req.user, req.params.maDP) });
});

// POST /api/reviews
const create = asyncHandler(async (req, res) => {
  const data = await reviewService.create(req.user, req.body, { ip: req.ip });
  res.status(201).json({ data, message: 'Cảm ơn bạn đã đánh giá!' });
});

module.exports = { criteria, eligibility, create };
