// Người phụ trách: Nguyễn Đức Trọng
// Model bảng DanhGia (BM05). Mỗi đơn đặt phòng tối đa 1 đánh giá (ràng buộc UQ_DanhGia_MaDP).
// Module kiểm duyệt của Sang (UC26) dùng findById() và updateStatus() để ẩn/hiện/xóa đánh giá.
const db = require('../config/db');

const REVIEW_STATUS = Object.freeze({ HIEN_THI: 'HIEN_THI', DA_AN: 'DA_AN', DA_XOA: 'DA_XOA' });

async function findById(maDG, t = null) {
  return db.queryOne(
    `SELECT MaDG, MaDP, MaKH, MaHomestay, SoSao, YKien, NgayGui, TrangThai, BiBaoCao, LyDoXuLy
       FROM DanhGia WHERE MaDG = ?`,
    [maDG],
    t,
  );
}

async function findByBooking(maDP, t = null) {
  return db.queryOne('SELECT MaDG, MaDP, TrangThai, NgayGui FROM DanhGia WHERE MaDP = ?', [maDP], t);
}

async function create({ maDG, maDP, maKH, maHomestay, soSao, yKien }, t = null) {
  return db.query(
    `INSERT INTO DanhGia (MaDG, MaDP, MaKH, MaHomestay, SoSao, YKien, TrangThai)
     VALUES (?, ?, ?, ?, ?, ?, 'HIEN_THI')`,
    [maDG, maDP, maKH, maHomestay, soSao, yKien || null],
    t,
  );
}

/** Điểm trung bình và số đánh giá đang hiển thị của nhiều homestay: { HM000001: { diemTB, soDanhGia } } */
async function statsByHomestays(maHomestays, t = null) {
  if (!maHomestays.length) return {};
  const rows = await db.query(
    `SELECT MaHomestay, ROUND(AVG(SoSao), 1) AS DiemTB, COUNT(*) AS SoDanhGia
       FROM DanhGia
      WHERE TrangThai = 'HIEN_THI' AND MaHomestay IN (?)
      GROUP BY MaHomestay`,
    [maHomestays],
    t,
  );
  return Object.fromEntries(rows.map((r) => [r.maHomestay, { diemTB: Number(r.diemTB), soDanhGia: Number(r.soDanhGia) }]));
}

/** Số đánh giá theo từng mức sao: { 5: 3, 4: 1, 3: 0, 2: 0, 1: 0 } */
async function starDistribution(maHomestay, t = null) {
  const rows = await db.query(
    `SELECT SoSao, COUNT(*) AS SoLuong FROM DanhGia
      WHERE MaHomestay = ? AND TrangThai = 'HIEN_THI' GROUP BY SoSao`,
    [maHomestay],
    t,
  );
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  rows.forEach((r) => { dist[r.soSao] = Number(r.soLuong); });
  return dist;
}

/** Đánh giá đang hiển thị mới nhất của một homestay, kèm tên khách. */
async function listVisibleByHomestay(maHomestay, limit = 20, t = null) {
  return db.query(
    `SELECT d.MaDG, d.SoSao, d.YKien, d.NgayGui, k.HoTen AS TenKhach
       FROM DanhGia d
       JOIN KhachHang k ON k.MaKH = d.MaKH
      WHERE d.MaHomestay = ? AND d.TrangThai = 'HIEN_THI'
      ORDER BY d.NgayGui DESC
      LIMIT ?`,
    [maHomestay, limit],
    t,
  );
}

/** Dành cho UC26 (Sang): đổi trạng thái hiển thị, ghi người và lý do xử lý. */
async function updateStatus(maDG, { trangThai, lyDoXuLy, nguoiXuLy }, t = null) {
  return db.query(
    'UPDATE DanhGia SET TrangThai = ?, LyDoXuLy = ?, NguoiXuLy = ?, NgayXuLy = NOW() WHERE MaDG = ?',
    [trangThai, lyDoXuLy || null, nguoiXuLy || null, maDG],
    t,
  );
}

module.exports = {
  REVIEW_STATUS,
  findById,
  findByBooking,
  create,
  statsByHomestays,
  starDistribution,
  listVisibleByHomestay,
  updateStatus,
};
