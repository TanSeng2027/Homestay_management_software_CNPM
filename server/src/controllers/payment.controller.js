const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/payment.service');

exports.create = asyncHandler(async (req, res) => {
  const result = await paymentService.payDeposit(req.body, req.user);
  res.status(201).json({ data: result });
});

exports.depositInfo = asyncHandler(async (req, res) => {
  res.json({ data: await paymentService.getDepositInfo(req.params.maDP, req.user) });
});

exports.list = asyncHandler(async (req, res) => {
  res.json({ data: await paymentService.listTransactions(req.query, req.user) });
});
