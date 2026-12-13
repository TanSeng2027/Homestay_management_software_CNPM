const asyncHandler = require('../utils/asyncHandler');
const reportService = require('../services/report.service');

const ok = (fn, status = 200) => asyncHandler(async (req, res) => res.status(status).json({ data: await fn(req) }));

exports.revenue = ok((req) => reportService.revenueReport(req.query));
exports.tax = ok((req) => reportService.taxReport(req.query));
exports.saveTax = ok((req) => reportService.saveTaxReport(req.body, req.user), 201);
exports.occupancy = ok((req) => reportService.occupancyReport(req.query));
exports.dashboard = ok((req) => reportService.dashboard(req.query));
