const asyncHandler = require('../utils/asyncHandler');
const approvalService = require('../services/approval.service');

exports.list = asyncHandler(async (req, res) => {
  const { rows, counts, meta } = await approvalService.list(req.query);
  res.json({ data: rows, meta: { ...meta, counts } });
});

exports.detail = asyncHandler(async (req, res) => {
  res.json({ data: await approvalService.getDetail(req.params.id) });
});

exports.create = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await approvalService.createFromUser(req.body, req.user) });
});

const decide = (action) =>
  asyncHandler(async (req, res) => {
    res.json({ data: await approvalService.decide(req.params.id, action, req.body.yKien, req.user, { nhaCungCap: req.body.nhaCungCap }) });
  });

exports.approve = decide('approve');
exports.reject = decide('reject');
exports.return = decide('return');
