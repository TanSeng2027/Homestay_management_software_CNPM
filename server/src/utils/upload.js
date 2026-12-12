// Tải ảnh lên bằng multer. Dùng chung cho ảnh homestay (Tài) và ảnh kiểm tra phòng (Nhân).
// File lưu trong thư mục UPLOAD_DIR (mặc định server/uploads), phục vụ tĩnh tại /uploads.
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOAD_ROOT = process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads');
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024;

function createUploader(folder) {
  const dir = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(dir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: MAX_SIZE },
    fileFilter: (req, file, cb) => cb(null, IMAGE_TYPES.includes(file.mimetype)),
  });
}

/** Đường dẫn công khai của file đã tải, ví dụ /uploads/homestays/123.jpg */
function publicPath(folder, file) {
  return `/uploads/${folder}/${file.filename}`;
}

module.exports = { createUploader, publicPath, UPLOAD_ROOT };
