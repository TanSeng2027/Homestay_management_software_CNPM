// Người phụ trách: Lữ Chiến Tấn Sang
// Route module auth – gắn tại /api/auth (không cần đăng nhập).

const express = require('express');
const validate = require('../middlewares/validate');
const schema = require('../validators/auth.schema');
const controller = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', validate(schema.register), controller.register);                      // UC01
router.post('/login', validate(schema.login), controller.login);                               // UC02
router.post('/forgot-password', validate(schema.forgotPassword), controller.forgotPassword);   // MH32 bước 1
router.post('/verify-reset-code', validate(schema.verifyResetCode), controller.verifyResetCode); // MH32 bước 2
router.post('/reset-password', validate(schema.resetPassword), controller.resetPassword);       // MH32 bước 3

module.exports = router;
