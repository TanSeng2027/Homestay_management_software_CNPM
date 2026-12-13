// Người phụ trách: Nguyễn Đức Trọng
// Route module search – gắn tại /api/homestays. Không cần đăng nhập (khách vãng lai cũng tìm được).
// Lưu ý: homestay.routes của Tài cũng gắn tại /homestays (/owner/me, /:id/manage, POST, PUT...).
// Hai file không trùng đường dẫn: file này chỉ có GET / và GET /:id.

const express = require('express');
const validate = require('../middlewares/validate');
const schema = require('../validators/search.schema');
const controller = require('../controllers/search.controller');

const router = express.Router();

// UC05 – Tìm kiếm homestay (MH06, MH33)
router.get('/', validate(schema.search, 'query'), controller.search);

// UC06 – Xem chi tiết homestay (MH07)
router.get('/:id', validate(schema.idParam, 'params'), validate(schema.detailQuery, 'query'), controller.detail);

module.exports = router;
