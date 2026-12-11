// Người phụ trách: Lữ Chiến Tấn Sang
// Controller module auditLog: xem và xuất nhật ký hệ thống (MH31). Không có API sửa/xóa.

const auditLogService = require('../services/auditLog.service');
const { asyncHandler } = require('../middlewares/errorHandler');
const { getPaging, buildMeta } = require('../utils/pagination');

const list = asyncHandler(async (req, res) => {
  const { page, pageSize, limit, offset } = getPaging(req.query);
  const { rows, total } = await auditLogService.list({ ...req.query, limit, offset });
  res.json({ data: rows, meta: buildMeta(page, pageSize, total) });
});

const detail = asyncHandler(async (req, res) => {
  res.json({ data: await auditLogService.detail(req.params.id) });
});

const exportCsv = asyncHandler(async (req, res) => {
  const csv = await auditLogService.exportCsv(req.query);
  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="nhat-ky-he-thong-${stamp}.csv"`);
  res.send(csv);
});

module.exports = { list, detail, exportCsv };
