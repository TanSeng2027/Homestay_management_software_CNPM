const asyncHandler = require('../utils/asyncHandler');
const serviceService = require('../services/service.service');
const { publicPath } = require('../utils/upload');

exports.list = asyncHandler(async (req, res) => {
  res.json({ data: await serviceService.listServices(req.query) });
});

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await serviceService.createService(req.body, req.user) });
});

exports.update = asyncHandler(async (req, res) => {
  res.json({ data: await serviceService.updateService(req.params.id, req.body, req.user) });
});

exports.uploadImage = asyncHandler(async (req, res) => {
  const hinhAnh = req.file ? publicPath('services', req.file) : null;
  res.json({ data: await serviceService.updateService(req.params.id, { hinhAnh }, req.user) });
});
