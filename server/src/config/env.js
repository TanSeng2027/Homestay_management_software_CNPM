// Người phụ trách: Lữ Chiến Tấn Sang
// Đọc biến môi trường một lần, các file khác chỉ require file này (không đọc process.env trực tiếp).

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'homestay_goc_nho',
    // MySQL 8 xác thực bằng caching_sha2_password. Sau khi MySQL khởi động lại, mysql2 phải xin
    // khóa RSA của server; bản mysql2 mới chặn việc này nếu không có TLS. Cho phép khi DB ở máy mình.
    allowPublicKeyRetrieval:
      process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL !== undefined && process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL !== ''
        ? process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true'
        : ['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST || 'localhost'),
  },

  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
};

env.isProduction = env.nodeEnv === 'production';
env.isTest = env.nodeEnv === 'test';

if (!env.jwt.secret) {
  if (env.isProduction) {
    throw new Error('Thiếu JWT_SECRET trong file .env');
  }
  env.jwt.secret = 'dev-secret-chi-dung-khi-chay-thu';
  if (!env.isTest) {
    console.warn('[env] Chưa đặt JWT_SECRET, đang dùng khóa tạm cho môi trường phát triển.');
  }
}

module.exports = env;
