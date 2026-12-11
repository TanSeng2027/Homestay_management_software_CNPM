// Người phụ trách: Lữ Chiến Tấn Sang
// Phân trang dùng chung cho API danh sách.
//   GET /users?page=2&pageSize=10
//   -> { data: [...], meta: { page: 2, pageSize: 10, total: 37, totalPages: 4 } }
//
//   const { getPaging, buildMeta } = require('../utils/pagination');
//   const { page, pageSize, limit, offset } = getPaging(req.query);
//   const { rows, total } = await Model.list({ ...filters, limit, offset });
//   res.json({ data: rows, meta: buildMeta(page, pageSize, total) });

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

function getPaging(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(query.pageSize, 10) || DEFAULT_PAGE_SIZE));
  return { page, pageSize, limit: pageSize, offset: (page - 1) * pageSize };
}

function buildMeta(page, pageSize, total) {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

module.exports = { getPaging, buildMeta, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE };
