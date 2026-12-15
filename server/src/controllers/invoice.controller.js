const asyncHandler = require('../utils/asyncHandler');
const invoiceService = require('../services/invoice.service');

exports.list = asyncHandler(async (req, res) => {
  const { rows, meta } = await invoiceService.listInvoices(req.query, req.user);
  res.json({ data: rows, meta });
});

exports.detail = asyncHandler(async (req, res) => {
  res.json({ data: await invoiceService.getInvoice(req.params.id, req.user) });
});

exports.pdf = asyncHandler(async (req, res) => {
  await invoiceService.getInvoice(req.params.id, req.user); // báo lỗi 404/403 trước khi gửi header PDF
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${req.params.id}.pdf"`);
  await invoiceService.writePdf(req.params.id, req.user, res);
});
