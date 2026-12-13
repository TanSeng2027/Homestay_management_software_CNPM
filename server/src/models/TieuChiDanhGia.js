// Người phụ trách: Nguyễn Đức Trọng
// Model bảng TieuChiDanhGia: 4 tiêu chí của phiếu BM05 (Vệ sinh, Thái độ phục vụ, Trang thiết bị, Vị trí).
const db = require('../config/db');

async function findAll(t = null) {
  return db.query('SELECT MaTieuChi, TenTieuChi, ThuTu FROM TieuChiDanhGia ORDER BY ThuTu, MaTieuChi', [], t);
}

module.exports = { findAll };
