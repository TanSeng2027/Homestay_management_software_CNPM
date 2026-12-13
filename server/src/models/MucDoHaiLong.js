// Người phụ trách: Nguyễn Đức Trọng
// Model bảng MucDoHaiLong: 3 mức Hài lòng / Bình thường / Không hài lòng của mỗi tiêu chí.
const db = require('../config/db');

async function findAll(t = null) {
  return db.query('SELECT MaMucDo, TenMucDo, DiemQuyDoi FROM MucDoHaiLong ORDER BY DiemQuyDoi DESC', [], t);
}

module.exports = { findAll };
