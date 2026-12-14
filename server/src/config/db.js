// Người phụ trách: Lữ Chiến Tấn Sang
// Kết nối MySQL và transaction helper dùng chung.
//
// Cách dùng trong model:
//   const db = require('../config/db');
//   const rows = await db.query('SELECT * FROM Phong WHERE MaPhong = ?', [maPhong], t);
//   const row  = await db.queryOne('SELECT ...', [...], t);
//
// Cách dùng transaction trong service:
//   await db.transaction(async (t) => {
//     await DatPhong.create({...}, t);
//     await paymentService.recordTransaction({...}, t);
//   });
//
// Tham số `t` luôn đứng cuối và có thể bỏ trống: khi không có `t`, câu lệnh chạy trên pool.
// Tên cột trong CSDL viết PascalCase (MaND, HoTen); kết quả trả về được đổi sang camelCase
// bằng cách hạ chữ cái đầu (MaND -> maND, HoTen -> hoTen) để dùng thống nhất ở JS và API.
//
// Dùng chung với Sequelize (model của Tài, Nhân, Nam – nạp qua models/index.js):
//   const { sequelize } = require('../config/db');
//   db.transaction() mở transaction của Sequelize, nên trong cùng một `t` có thể gọi lẫn
//   Model.create({...}, { transaction: t }) và db.query(sql, params, t) – cả hai chạy chung
//   một kết nối, cùng commit hoặc cùng rollback.

const mysql = require('mysql2/promise');
const { Sequelize } = require('sequelize');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  timezone: '+07:00',
  decimalNumbers: true,
  allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval,
});

const sequelize = new Sequelize(env.db.database, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  timezone: '+07:00',
  logging: false,
  dialectOptions: { charset: 'utf8mb4', decimalNumbers: true, allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval },
  define: { freezeTableName: true, timestamps: false },
  pool: { max: 10, min: 0, idle: 10000 },
});

/** `t` là transaction của Sequelize (có thuộc tính connection kiểu mysql2 callback). */
function isSequelizeTransaction(t) {
  return Boolean(t && t.sequelize && t.connection);
}

/** Lấy đối tượng có hàm query() trả Promise ứng với `t`. */
function executorOf(t) {
  if (!t) return pool;
  if (isSequelizeTransaction(t)) return t.connection.promise();
  return t; // kết nối mysql2/promise (tương thích ngược)
}

function toCamelKey(key) {
  return key.charAt(0).toLowerCase() + key.slice(1);
}

function camelizeRow(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
  const out = {};
  for (const [key, value] of Object.entries(row)) {
    out[toCamelKey(key)] = value;
  }
  return out;
}

/**
 * Chạy một câu SQL.
 * - SELECT: trả về mảng dòng (đã camelCase).
 * - INSERT/UPDATE/DELETE: trả về ResultSetHeader ({ affectedRows, insertId, ... }).
 */
async function query(sql, params = [], t = null) {
  const executor = executorOf(t);
  const [result] = await executor.query(sql, params);
  if (Array.isArray(result)) return result.map(camelizeRow);
  return result;
}

/** Chạy SELECT và lấy dòng đầu tiên, không có thì trả về null. */
async function queryOne(sql, params = [], t = null) {
  const rows = await query(sql, params, t);
  return rows[0] || null;
}

/**
 * Bọc nhiều thao tác trong một transaction (của Sequelize). Nếu `fn` ném lỗi thì rollback.
 * Nếu đã có `outerT` (đang ở trong transaction khác) thì chạy luôn trên transaction đó.
 */
async function transaction(fn, outerT = null) {
  if (outerT) return fn(outerT);
  return sequelize.transaction((t) => fn(t));
}

/** maVT -> MaVT, soLanSai -> SoLanSai (ngược với camelizeRow). */
function toColumn(key) {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

/**
 * Dựng phần SET cho câu UPDATE từ object camelCase. Bỏ qua khóa undefined và khóa không nằm trong `allowed`.
 *   const { clause, values } = db.buildSet({ hoTen, soDienThoai }, ['hoTen', 'soDienThoai']);
 *   await db.query(`UPDATE NguoiDung SET ${clause} WHERE MaND = ?`, [...values, maND], t);
 */
function buildSet(fields, allowed = null) {
  const parts = [];
  const values = [];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    if (allowed && !allowed.includes(key)) continue;
    parts.push(`${toColumn(key)} = ?`);
    values.push(value);
  }
  return { clause: parts.join(', '), values, isEmpty: parts.length === 0 };
}

async function ping() {
  await pool.query('SELECT 1');
}

async function close() {
  await Promise.all([pool.end(), sequelize.close()]);
}

module.exports = {
  pool,
  sequelize,
  Sequelize,
  isSequelizeTransaction,
  query,
  queryOne,
  transaction,
  buildSet,
  toColumn,
  ping,
  close,
  camelizeRow,
};
