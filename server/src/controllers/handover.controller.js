const asyncHandler = require('../utils/asyncHandler');
const handoverService = require('../services/handover.service');

const ok = (fn, status = 200) => asyncHandler(async (req, res) => res.status(status).json({ data: await fn(req) }));

exports.summary = ok((req) => handoverService.getSummary(req.query, req.user));
exports.list = ok((req) => handoverService.list(req.query));
exports.pending = ok((req) => handoverService.pendingForMe(req.user));
exports.create = ok((req) => handoverService.create(req.body, req.user), 201);
exports.accept = ok((req) => handoverService.respond(req.params.id, { hanhDong: 'NHAN', ghiChu: req.body.ghiChu }, req.user));
exports.report = ok((req) => handoverService.respond(req.params.id, { hanhDong: 'SAI_LECH', ghiChu: req.body.ghiChu }, req.user));
