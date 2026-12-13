const asyncHandler = require('../utils/asyncHandler');
const transactionService = require('../services/transaction.service');

exports.list = asyncHandler(async (req, res) => {
  const { rows, tongHop, meta } = await transactionService.listTransactions(req.query);
  res.json({ data: rows, meta: { ...meta, tongHop } });
});

exports.reconcile = asyncHandler(async (req, res) => {
  res.json({ data: await transactionService.reconcile(req.body, req.user) });
});

exports.refunds = asyncHandler(async (req, res) => {
  res.json({ data: await transactionService.listRefunds(req.query) });
});

exports.refund = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await transactionService.processRefund(req.body, req.user) });
});
