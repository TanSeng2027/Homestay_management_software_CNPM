// Người phụ trách: Lữ Chiến Tấn Sang
// Model bảng ChucNang.

const db = require('../config/db');

async function findAll(t = null) {
  return db.query('SELECT MaCN, TenCN, Nhom, ThuTu FROM ChucNang ORDER BY ThuTu, MaCN', [], t);
}

async function findById(maCN, t = null) {
  return db.queryOne('SELECT MaCN, TenCN, Nhom, ThuTu FROM ChucNang WHERE MaCN = ?', [maCN], t);
}

module.exports = { findAll, findById };
