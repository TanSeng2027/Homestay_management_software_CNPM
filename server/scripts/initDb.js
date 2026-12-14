// Người phụ trách: Lữ Chiến Tấn Sang
// Tạo lại database theo DB_NAME, chạy database/schema.sql rồi database/seed.sql.
// Chạy: npm run db:init   (CẢNH BÁO: xóa toàn bộ dữ liệu hiện có trong các bảng)

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

async function run() {
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval,
  });

  try {
    const dbName = env.db.database.replace(/`/g, '');
    console.log(`[db:init] Tạo database \`${dbName}\` nếu chưa có…`);
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await conn.query(`USE \`${dbName}\``);

    for (const file of ['schema.sql', 'seed.sql']) {
      const sql = fs.readFileSync(path.join(__dirname, '../database', file), 'utf8');
      console.log(`[db:init] Chạy ${file}…`);
      await conn.query(sql);
    }
    console.log('[db:init] Xong. Đăng nhập thử bằng admin@gocnho.local / Matkhau@123');
  } finally {
    await conn.end();
  }
}

run().catch((err) => {
  console.error('[db:init] Lỗi:', err.message);
  process.exit(1);
});
