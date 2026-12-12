const asyncHandler = require('../utils/asyncHandler');
const homestayService = require('../services/homestay.service');
const { publicPath } = require('../utils/upload');

exports.listMine = asyncHandler(async (req, res) => {
  res.json({ data: await homestayService.listForManager(req.user) });
});

exports.getForManage = asyncHandler(async (req, res) => {
  res.json({ data: await homestayService.getForManage(req.params.id, req.user) });
});

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await homestayService.create(req.body, req.user) });
});

exports.update = asyncHandler(async (req, res) => {
  res.json({ data: await homestayService.update(req.params.id, req.body, req.user) });
});

exports.uploadImages = asyncHandler(async (req, res) => {
  const paths = (req.files || []).map((file) => publicPath('homestays', file));
  res.json({ data: await homestayService.addImages(req.params.id, paths, req.user) });
});

exports.submit = asyncHandler(async (req, res) => {
  res.json({ data: await homestayService.submit(req.params.id, req.user) });
});
