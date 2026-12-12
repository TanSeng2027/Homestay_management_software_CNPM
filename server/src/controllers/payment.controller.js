const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/payment.service');

// THU_COC: nộp cọc cho đơn (MH09); THANH_TOAN: thu tiền hóa đơn khi trả phòng (MH17D)
exports.create = asyncHandler(async (req, res) => {
  const result =
    req.body.loai === 'THANH_TOAN'
      ? await require('../services/checkout.service').payInvoice(req.body, req.user)
      : await paymentService.payDeposit(req.body, req.user);
  res.status(201).json({ data: result });
});

exports.depositInfo = asyncHandler(async (req, res) => {
  res.json({ data: await paymentService.getDepositInfo(req.params.maDP, req.user) });
});

exports.list = asyncHandler(async (req, res) => {
  res.json({ data: await paymentService.listTransactions(req.query, req.user) });
});
