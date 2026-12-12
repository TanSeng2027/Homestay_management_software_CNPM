const asyncHandler = require('../utils/asyncHandler');
const customerService = require('../services/customer.service');

exports.list = asyncHandler(async (req, res) => {
  const { rows, meta } = await customerService.searchCustomers(req.query);
  res.json({ data: rows, meta });
});

exports.detail = asyncHandler(async (req, res) => {
  res.json({ data: await customerService.getCustomerDetail(req.params.id) });
});

exports.update = asyncHandler(async (req, res) => {
  res.json({ data: await customerService.updateCustomer(req.params.id, req.body, req.user) });
});
