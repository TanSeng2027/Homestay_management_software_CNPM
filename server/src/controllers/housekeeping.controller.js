const asyncHandler = require('../utils/asyncHandler');
const housekeepingService = require('../services/housekeeping.service');
const { publicPath } = require('../utils/upload');

exports.tasks = asyncHandler(async (req, res) => {
  res.json({ data: await housekeepingService.getTasks() });
});

exports.start = asyncHandler(async (req, res) => {
  res.json({ data: await housekeepingService.start(req.params.maPhong, req.user) });
});

exports.finish = asyncHandler(async (req, res) => {
  const hinhAnh = (req.files || []).map((file) => publicPath('housekeeping', file));
  res.json({ data: await housekeepingService.finish(req.params.maPhong, { ...req.body, hinhAnh }, req.user) });
});

exports.requestInspection = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await housekeepingService.requestInspection(req.params.id, req.user) });
});
