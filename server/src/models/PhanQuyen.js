// Người phụ trách: Lữ Chiến Tấn Sang
// Model bảng PhanQuyen (vai trò × chức năng × 6 hành động).

const db = require('../config/db');

const ACTION_COLUMNS = ['Xem', 'Them', 'Sua', 'Xoa', 'Duyet', 'Xuat'];

function toBooleans(row) {
  return {
    maVT: row.maVT,
    maCN: row.maCN,
    xem: Boolean(row.xem),
    them: Boolean(row.them),
    sua: Boolean(row.sua),
    xoa: Boolean(row.xoa),
    duyet: Boolean(row.duyet),
    xuat: Boolean(row.xuat),
  };
}

async function findByRole(maVT, t = null) {
  const rows = await db.query(
    `SELECT MaVT, MaCN, ${ACTION_COLUMNS.join(', ')} FROM PhanQuyen WHERE MaVT = ? ORDER BY MaCN`,
    [maVT],
    t,
  );
  return rows.map(toBooleans);
}

/**
 * Ghi đè toàn bộ quyền của một vai trò. Dòng không có hành động nào được bật thì không lưu.
 * @param {string} maVT
 * @param {Array<{maCN, xem, them, sua, xoa, duyet, xuat}>} list
 */
async function replaceForRole(maVT, list, t) {
  await db.query('DELETE FROM PhanQuyen WHERE MaVT = ?', [maVT], t);

  const rows = list
    .filter((q) => ACTION_COLUMNS.some((col) => q[col.toLowerCase()]))
    .map((q) => [maVT, q.maCN, ...ACTION_COLUMNS.map((col) => (q[col.toLowerCase()] ? 1 : 0))]);

  if (rows.length > 0) {
    await db.query(
      `INSERT INTO PhanQuyen (MaVT, MaCN, ${ACTION_COLUMNS.join(', ')}) VALUES ?`,
      [rows],
      t,
    );
  }
}

module.exports = { findByRole, replaceForRole, ACTION_COLUMNS };
