// Người phụ trách: Lữ Chiến Tấn Sang
// Model bảng NhatKyHeThong – chỉ thêm và đọc, không có hàm sửa/xóa.
// Module khác ghi nhật ký qua auditLogService.log(...), không gọi model này.

const db = require('../config/db');

function toJson(value) {
  if (value === undefined || value === null) return null;
  return JSON.stringify(value);
}

async function create({ maND, maCN, hanhDong, bang, maBanGhi, giaTriTruoc, giaTriSau, diaChiIP }, t = null) {
  const result = await db.query(
    `INSERT INTO NhatKyHeThong (MaND, MaCN, HanhDong, Bang, MaBanGhi, GiaTriTruoc, GiaTriSau, DiaChiIP)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      maND || null,
      maCN || null,
      hanhDong,
      bang || null,
      maBanGhi != null ? String(maBanGhi) : null,
      toJson(giaTriTruoc),
      toJson(giaTriSau),
      diaChiIP || null,
    ],
    t,
  );
  return result.insertId;
}

function buildWhere({ tuNgay, denNgay, maND, maCN, hanhDong, bang, q }) {
  const where = [];
  const params = [];
  if (tuNgay) {
    where.push('k.ThoiGian >= ?');
    params.push(`${tuNgay} 00:00:00`);
  }
  if (denNgay) {
    where.push('k.ThoiGian <= ?');
    params.push(`${denNgay} 23:59:59`);
  }
  if (maND) {
    where.push('k.MaND = ?');
    params.push(maND);
  }
  if (maCN) {
    where.push('k.MaCN = ?');
    params.push(maCN);
  }
  if (hanhDong) {
    where.push('k.HanhDong = ?');
    params.push(hanhDong);
  }
  if (bang) {
    where.push('k.Bang = ?');
    params.push(bang);
  }
  if (q) {
    where.push('(k.MaBanGhi LIKE ? OR n.HoTen LIKE ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

const SELECT_LIST = `
  SELECT k.MaNK, k.ThoiGian, k.MaND, n.HoTen, v.TenVT, k.MaCN, c.TenCN,
         k.HanhDong, k.Bang, k.MaBanGhi, k.DiaChiIP
    FROM NhatKyHeThong k
    LEFT JOIN NguoiDung n ON n.MaND = k.MaND
    LEFT JOIN VaiTro v ON v.MaVT = n.MaVT
    LEFT JOIN ChucNang c ON c.MaCN = k.MaCN`;

/** Danh sách có lọc. Không truyền limit thì lấy hết (dùng khi xuất CSV, tối đa 10.000 dòng). */
async function list(filters = {}, t = null) {
  const { sql, params } = buildWhere(filters);
  const limit = filters.limit || 10000;
  const offset = filters.offset || 0;

  const rows = await db.query(
    `${SELECT_LIST} ${sql} ORDER BY k.ThoiGian DESC, k.MaNK DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
    t,
  );
  const countRow = await db.queryOne(
    `SELECT COUNT(*) AS Total FROM NhatKyHeThong k LEFT JOIN NguoiDung n ON n.MaND = k.MaND ${sql}`,
    params,
    t,
  );
  return { rows, total: countRow ? countRow.total : 0 };
}

async function findById(maNK, t = null) {
  return db.queryOne(
    `SELECT k.MaNK, k.ThoiGian, k.MaND, n.HoTen, v.TenVT, k.MaCN, c.TenCN,
            k.HanhDong, k.Bang, k.MaBanGhi, k.GiaTriTruoc, k.GiaTriSau, k.DiaChiIP,
            nb.HoTen AS TenBanGhi
       FROM NhatKyHeThong k
       LEFT JOIN NguoiDung n ON n.MaND = k.MaND
       LEFT JOIN VaiTro v ON v.MaVT = n.MaVT
       LEFT JOIN ChucNang c ON c.MaCN = k.MaCN
       -- Bản ghi là tài khoản thì lấy kèm họ tên để người xem không phải tra mã
       LEFT JOIN NguoiDung nb ON k.Bang = 'NguoiDung' AND nb.MaND = k.MaBanGhi
      WHERE k.MaNK = ?`,
    [maNK],
    t,
  );
}

module.exports = { create, list, findById };
