// Người phụ trách: Nguyễn Đức Trọng
// Model bảng ChiTietDanhGia: mỗi đánh giá có một dòng cho từng tiêu chí.
const db = require('../config/db');

/** Ghi các dòng chi tiết của một đánh giá. rows: [{ maTieuChi, maMucDo }] */
async function createMany(maDG, rows, t = null) {
  if (!rows.length) return null;
  const placeholders = rows.map(() => '(?, ?, ?)').join(', ');
  const values = rows.flatMap((r) => [maDG, r.maTieuChi, r.maMucDo]);
  return db.query(`INSERT INTO ChiTietDanhGia (MaDG, MaTieuChi, MaMucDo) VALUES ${placeholders}`, values, t);
}

/** Chi tiết của nhiều đánh giá: trả về [{ maDG, maTieuChi, tenTieuChi, maMucDo, tenMucDo }] */
async function findByReviewIds(maDGs, t = null) {
  if (!maDGs.length) return [];
  return db.query(
    `SELECT c.MaDG, c.MaTieuChi, tc.TenTieuChi, c.MaMucDo, md.TenMucDo
       FROM ChiTietDanhGia c
       JOIN TieuChiDanhGia tc ON tc.MaTieuChi = c.MaTieuChi
       JOIN MucDoHaiLong md ON md.MaMucDo = c.MaMucDo
      WHERE c.MaDG IN (?)
      ORDER BY tc.ThuTu`,
    [maDGs],
    t,
  );
}

/** Tỷ lệ khách chọn "Hài lòng" theo từng tiêu chí của một homestay (chỉ đánh giá đang hiển thị). */
async function satisfactionByCriteria(maHomestay, t = null) {
  return db.query(
    `SELECT tc.MaTieuChi, tc.TenTieuChi,
            COUNT(c.MaDG) AS SoPhieu,
            SUM(CASE WHEN md.DiemQuyDoi = (SELECT MAX(DiemQuyDoi) FROM MucDoHaiLong) THEN 1 ELSE 0 END) AS SoHaiLong
       FROM TieuChiDanhGia tc
       LEFT JOIN ChiTietDanhGia c ON c.MaTieuChi = tc.MaTieuChi
            AND c.MaDG IN (SELECT MaDG FROM DanhGia WHERE MaHomestay = ? AND TrangThai = 'HIEN_THI')
       LEFT JOIN MucDoHaiLong md ON md.MaMucDo = c.MaMucDo
      GROUP BY tc.MaTieuChi, tc.TenTieuChi, tc.ThuTu
      ORDER BY tc.ThuTu`,
    [maHomestay],
    t,
  );
}

module.exports = { createMany, findByReviewIds, satisfactionByCriteria };
