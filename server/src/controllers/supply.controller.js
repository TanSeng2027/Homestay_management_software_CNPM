const asyncHandler = require('../utils/asyncHandler');
const supplyService = require('../services/supply.service');
const approvalService = require('../services/approval.service');

const ok = (fn, status = 200) => asyncHandler(async (req, res) => res.status(status).json({ data: await fn(req) }));

exports.types = ok(() => supplyService.listSupplyTypes());
exports.list = asyncHandler(async (req, res) => {
  const { rows, thongKe } = await supplyService.listSupplies(req.query);
  res.json({ data: rows, meta: { thongKe } });
});
exports.create = ok((req) => supplyService.createSupply(req.body, req.user), 201);
exports.update = ok((req) => supplyService.updateSupply(req.params.id, req.body, req.user));
exports.topExports = ok((req) => supplyService.topExports(req.query));
exports.movements = asyncHandler(async (req, res) => {
  const { rows, meta } = await supplyService.listMovements(req.query);
  res.json({ data: rows, meta });
});
exports.importStock = ok((req) => supplyService.importStock(req.body, req.user), 201);
exports.exportStock = ok((req) => supplyService.exportToRoom(req.body, req.user), 201);
exports.requests = ok((req) => supplyService.listRequests(req.query, req.user));
exports.createRequest = ok((req) => supplyService.createRequest(req.body, req.user), 201);
// Duyệt đề xuất đi qua approvalService để dùng chung luật và lịch sử với MH22
exports.approve = ok((req) => approvalService.decide(req.params.id, 'approve', req.body.yKien, req.user, { nhaCungCap: req.body.nhaCungCap }));
exports.reject = ok((req) => approvalService.decide(req.params.id, 'reject', req.body.yKien, req.user));
