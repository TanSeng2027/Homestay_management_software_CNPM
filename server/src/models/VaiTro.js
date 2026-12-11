// Người phụ trách: Lữ Chiến Tấn Sang
// Model bảng VaiTro.

const db = require('../config/db');

async function findAll(t = null) {
  return db.query(
    `SELECT v.MaVT, v.TenVT, v.MoTa, v.LaNhanVien,
            (SELECT COUNT(*) FROM NguoiDung n WHERE n.MaVT = v.MaVT) AS SoTaiKhoan
       FROM VaiTro v
      ORDER BY v.LaNhanVien, FIELD(v.MaVT, 'KH','LT','BP','FB','KT','QL','CH','QTV')`,
    [],
    t,
  );
}

async function findById(maVT, t = null) {
  return db.queryOne('SELECT MaVT, TenVT, MoTa, LaNhanVien FROM VaiTro WHERE MaVT = ?', [maVT], t);
}

module.exports = { findAll, findById };
