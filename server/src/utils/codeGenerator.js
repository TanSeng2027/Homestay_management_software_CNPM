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
//
// Với model Sequelize (phần Tài, Nhân, Nam) gọi kiểu ngắn:
//   const codeGenerator = require('../utils/codeGenerator');
//   const maDP = await codeGenerator.generate(DatPhong, 'MaDP', 'DP', t);

const db = require('../config/db');

const PREFIX = Object.freeze({
  NGUOI_DUNG: { prefix: 'ND', table: 'NguoiDung', column: 'MaND' },
  KHACH_HANG: { prefix: 'KH', table: 'KhachHang', column: 'MaKH' },
  NHAN_VIEN: { prefix: 'NV', table: 'NhanVien', column: 'MaNV' },
  DAT_PHONG: { prefix: 'DP', table: 'DatPhong', column: 'MaDP' },
  HO_SO_LUU_TRU: { prefix: 'HS', table: 'HoSoLuuTru', column: 'MaHoSo' },
  HOA_DON: { prefix: 'HD', table: 'HoaDon', column: 'MaHD' },
  GIAO_DICH: { prefix: 'GD', table: 'GiaoDichThanhToan', column: 'MaGD' },
  DANH_GIA: { prefix: 'DG', table: 'DanhGia', column: 'MaDG' },
  PHIEU_NHAP_VAT_TU: { prefix: 'PN', table: 'GiaoDichVatTu', column: 'MaPhieu' },
  PHIEU_XUAT_VAT_TU: { prefix: 'PX', table: 'GiaoDichVatTu', column: 'MaPhieu' },
  // Homestay, Phong, LoaiPhong, DichVu, YeuCauPheDuyet, GiaoCa dùng khóa số tự tăng – không cần sinh mã.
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

/** Tên bảng của một model Sequelize (getTableName() có thể trả về chuỗi hoặc { tableName }). */
function tableNameOf(Model) {
  const name = typeof Model.getTableName === 'function' ? Model.getTableName() : Model.tableName;
  return typeof name === 'string' ? name : name.tableName;
}

/**
 * Kiểu ngắn cho model Sequelize: generate(DatPhong, 'MaDP', 'DP', t) -> 'DP000123'.
 * @param {object} Model   Model Sequelize (hoặc tên bảng dạng chuỗi)
 * @param {string} column  Cột khóa
 * @param {string} prefix  Tiền tố mã
 * @param {object} [t]     Transaction đang mở (nên có)
 */
async function generate(Model, column, prefix, t = null) {
  const table = typeof Model === 'string' ? Model : tableNameOf(Model);
  return generateCode({ prefix, table, column }, t);
}

module.exports = { generateCode, generate, formatCode, PREFIX };
