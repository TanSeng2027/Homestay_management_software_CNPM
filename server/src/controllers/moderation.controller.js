// Người phụ trách: Lữ Chiến Tấn Sang
// Controller module moderation: kiểm duyệt homestay (UC25), quản lý đánh giá (UC26).

const moderationService = require('../services/moderation.service');
const { asyncHandler } = require('../middlewares/errorHandler');
const { getPaging, buildMeta } = require('../utils/pagination');

const actorOf = (req) => ({ maND: req.user.maND, ip: req.ip });

// ----- UC25 -----
const listHomestays = asyncHandler(async (req, res) => {
  const { page, pageSize, limit, offset } = getPaging(req.query);
  const { rows, total, demTheoTrangThai } = await moderationService.listHomestays({ ...req.query, limit, offset });
  res.json({ data: rows, meta: { ...buildMeta(page, pageSize, total), demTheoTrangThai } });
});

const getHomestay = asyncHandler(async (req, res) => {
  res.json({ data: await moderationService.getHomestay(req.params.id) });
});

const approveHomestay = asyncHandler(async (req, res) => {
  const data = await moderationService.approveHomestay(actorOf(req), req.params.id, req.body);
  res.json({ data, message: 'Đã duyệt homestay' });
});

const rejectHomestay = asyncHandler(async (req, res) => {
  const data = await moderationService.rejectHomestay(actorOf(req), req.params.id, req.body);
  res.json({ data, message: 'Đã từ chối homestay' });
});

// ----- UC26 -----
const listReviews = asyncHandler(async (req, res) => {
  const { page, pageSize, limit, offset } = getPaging(req.query);
  const { rows, total } = await moderationService.listReviews({ ...req.query, limit, offset });
  res.json({ data: rows, meta: buildMeta(page, pageSize, total) });
});

const setReviewVisibility = asyncHandler(async (req, res) => {
  const data = await moderationService.setReviewVisibility(actorOf(req), req.params.id, req.body);
  res.json({ data, message: data.trangThai === 'DA_AN' ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá' });
});

const deleteReview = asyncHandler(async (req, res) => {
  const data = await moderationService.deleteReview(actorOf(req), req.params.id, req.body);
  res.json({ data, message: 'Đã xóa đánh giá' });
});

module.exports = {
  listHomestays,
  getHomestay,
  approveHomestay,
  rejectHomestay,
  listReviews,
  setReviewVisibility,
  deleteReview,
};
