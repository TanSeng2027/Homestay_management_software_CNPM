// Người phụ trách: Lữ Chiến Tấn Sang
// Khởi tạo Express: middleware chung -> /api routes -> 404 -> errorHandler.
// Chạy: npm run dev (nodemon) hoặc npm start. File test require app này mà không mở cổng.

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const { UPLOAD_ROOT } = require('./utils/upload');

const app = express();

app.set('trust proxy', 1); // lấy đúng IP khách cho nhật ký khi chạy sau proxy
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
if (!env.isTest) app.use(morgan(env.isProduction ? 'combined' : 'dev'));

// Ảnh tải lên (utils/upload.js – multer lưu vào UPLOAD_DIR, mặc định server/uploads)
app.use('/uploads', express.static(UPLOAD_ROOT));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  const db = require('./config/db');
  db.ping()
    .then(() => console.log(`[db] Đã kết nối MySQL ${env.db.host}:${env.db.port}/${env.db.database}`))
    .catch((err) => console.error('[db] Chưa kết nối được MySQL:', err.message));

  app.listen(env.port, () => {
    console.log(`[server] Homestay Góc Nhỏ API chạy tại http://localhost:${env.port}/api`);
  });
}

module.exports = app;
