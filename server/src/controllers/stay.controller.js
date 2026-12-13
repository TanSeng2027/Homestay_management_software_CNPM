const asyncHandler = require('../utils/asyncHandler');
const stayService = require('../services/stay.service');

exports.today = asyncHandler(async (req, res) => {
  res.json({ data: await stayService.getToday(req.query) });
});

exports.active = asyncHandler(async (req, res) => {
  res.json({ data: await stayService.getActiveStays(req.query) });
});

exports.roomSuggestions = asyncHandler(async (req, res) => {
  res.json({ data: await stayService.getRoomSuggestions(req.query.maDP) });
});

exports.checkIn = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await stayService.checkIn(req.body, req.user) });
});

exports.detail = asyncHandler(async (req, res) => {
  res.json({ data: await stayService.getStay(req.params.id) });
});

exports.recordServices = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await stayService.recordServices(req.params.id, req.body, req.user) });
});

exports.listUsages = asyncHandler(async (req, res) => {
  res.json({ data: await stayService.listServiceUsages(req.query, req.user) });
});

exports.updateUsage = asyncHandler(async (req, res) => {
  res.json({ data: await stayService.updateServiceUsage(req.params.maSD, req.body, req.user) });
});

exports.cancelUsage = asyncHandler(async (req, res) => {
  await stayService.cancelServiceUsage(req.params.maSD, req.user);
  res.status(204).end();
});
