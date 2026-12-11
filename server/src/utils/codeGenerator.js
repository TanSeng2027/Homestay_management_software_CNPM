// Người phụ trách: Lữ Chiến Tấn Sang
// Sinh mã nghiệp vụ dạng <TIỀN TỐ><6 chữ số>: KH000001, DP000001, HD000001…
//
// Cách dùng (luôn gọi trong transaction để hai yêu cầu cùng lúc không lấy trùng mã):
//   const { generateCode, PREFIX } = require('../utils/codeGenerator');
//   await db.transaction(async (t) => {
//     const maDP = await generateCode(PREFIX.DAT_PHONG, t);
//     ...
//   });
//
// Thêm loại mã mới: thêm 1 dòng vào PREFIX (tiền tố, bảng, cột khóa).

const db = require('../config/db');

const PREFIX = Object.freeze({
  NGUOI_DUNG: { prefix: 'ND', table: 'NguoiDung', column: 'MaND' },
  KHACH_HANG: { prefix: 'KH', table: 'KhachHang', column: 'MaKH' },
  NHAN_VIEN: { prefix: 'NV', table: 'NhanVien', column: 'MaNV' },
  HOMESTAY: { prefix: 'HM', table: 'Homestay', column: 'MaHomestay' },
  DAT_PHONG: { prefix: 'DP', table: 'DatPhong', column: 'MaDP' },
  HO_SO_LUU_TRU: { prefix: 'HS', table: 'HoSoLuuTru', column: 'MaHoSo' },
  HOA_DON: { prefix: 'HD', table: 'HoaDon', column: 'MaHD' },
  GIAO_DICH: { prefix: 'GD', table: 'GiaoDichThanhToan', column: 'MaGD' },
  DANH_GIA: { prefix: 'DG', table: 'DanhGia', column: 'MaDG' },
  YEU_CAU_DUYET: { prefix: 'YC', table: 'YeuCauPheDuyet', column: 'MaYC' },
  GIAO_CA: { prefix: 'GC', table: 'GiaoCa', column: 'MaGiaoCa' },
  GIAO_DICH_VAT_TU: { prefix: 'VX', table: 'GiaoDichVatTu', column: 'MaGDVT' },
});

const DIGITS = 6;

function formatCode(prefix, number) {
  return `${prefix}${String(number).padStart(DIGITS, '0')}`;
}

/**
 * Lấy mã kế tiếp của một bảng.
 * @param {{prefix:string, table:string, column:string}} kind  Một giá trị trong PREFIX
 * @param {object} [t] Transaction đang mở (nên có)
 */
async function generateCode(kind, t = null) {
  const { prefix, table, column } = kind;
  // FOR UPDATE khóa các dòng đọc được tới khi transaction kết thúc, tránh hai đơn cùng lấy một mã.
  const lockClause = t ? ' FOR UPDATE' : '';
  const row = await db.queryOne(
    `SELECT ${column} AS ma FROM ${table}
      WHERE ${column} LIKE ? AND CHAR_LENGTH(${column}) = ?
      ORDER BY ${column} DESC LIMIT 1${lockClause}`,
    [`${prefix}%`, prefix.length + DIGITS],
    t,
  );
  const last = row ? Number(row.ma.slice(prefix.length)) || 0 : 0;
  return formatCode(prefix, last + 1);
}

module.exports = { generateCode, formatCode, PREFIX };
