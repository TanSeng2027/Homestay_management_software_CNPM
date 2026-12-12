const asyncHandler = require('../utils/asyncHandler');
const checkoutService = require('../services/checkout.service');

exports.billPreview = asyncHandler(async (req, res) => {
  res.json({ data: await checkoutService.getBillPreview(req.params.id, req.query) });
});

exports.createInvoice = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await checkoutService.createInvoice(req.params.id, req.body, req.user) });
});

exports.checkout = asyncHandler(async (req, res) => {
  res.json({ data: await checkoutService.checkout(req.params.id, req.user) });
});

exports.summary = asyncHandler(async (req, res) => {
  res.json({ data: await checkoutService.getCheckoutSummary(req.params.id) });
});

exports.updateNights = asyncHandler(async (req, res) => {
  res.json({ data: await checkoutService.updateNights(req.params.id, req.body, req.user) });
});

exports.lateCheckout = asyncHandler(async (req, res) => {
  res.status(201).json({ data: await checkoutService.requestLateCheckout(req.params.id, req.body, req.user) });
});

exports.cancelCheckout = asyncHandler(async (req, res) => {
  res.json({ data: await checkoutService.cancelCheckout(req.params.id, req.user) });
});
