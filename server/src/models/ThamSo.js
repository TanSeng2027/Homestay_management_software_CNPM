// Người phụ trách: Lữ Chiến Tấn Sang
// Model bảng ThamSo. Module khác KHÔNG gọi trực tiếp model này – dùng paramService.get('TS_xx').

const db = require('../config/db');

const SELECT = `
  SELECT t.MaTS, t.Nhom, t.MoTa, t.GiaTri, t.DonVi, t.KieuDuLieu, t.GiaTriMin, t.GiaTriMax,
         t.GhiChu, t.NguoiCapNhat, n.HoTen AS TenNguoiCapNhat, t.NgayCapNhat
    FROM ThamSo t
    LEFT JOIN NguoiDung n ON n.MaND = t.NguoiCapNhat`;

async function findAll(t = null) {
  return db.query(
    `${SELECT}
      ORDER BY FIELD(t.Nhom, 'Tài khoản','Nhân sự','Phòng','Vật tư','Đặt phòng','Thu chi','Đánh giá'), t.MaTS`,
    [],
    t,
  );
}

async function findById(maTS, t = null) {
  return db.queryOne(`${SELECT} WHERE t.MaTS = ?`, [maTS], t);
}

async function update(maTS, { giaTri, ghiChu, nguoiCapNhat }, t = null) {
  const { clause, values } = db.buildSet({ giaTri, ghiChu, nguoiCapNhat });
  return db.query(`UPDATE ThamSo SET ${clause}, NgayCapNhat = NOW() WHERE MaTS = ?`, [...values, maTS], t);
}

module.exports = { findAll, findById, update };
