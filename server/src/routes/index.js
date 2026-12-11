// Người phụ trách: Lữ Chiến Tấn Sang
// Gom route của mọi module dưới tiền tố /api.
// MỖI NGƯỜI CHỈ THÊM DÒNG router.use(...) CHO MODULE CỦA MÌNH vào đúng khu vực, không sửa dòng của người khác.

const express = require('express');

const router = express.Router();

router.get('/health', (req, res) => res.json({ data: { status: 'ok', time: new Date().toISOString() } }));

// ===== Sang – auth, user, role, param, auditLog, moderation =====
router.use('/auth', require('./auth.routes'));
router.use('/', require('./user.routes')); // /me, /users
router.use('/roles', require('./role.routes'));
router.use('/params', require('./param.routes'));
router.use('/audit-logs', require('./auditLog.routes'));
router.use('/moderation', require('./moderation.routes'));

// ===== Trọng – search, review =====
// router.use('/homestays', require('./search.routes'));
// router.use('/reviews', require('./review.routes'));

// ===== Tài – homestay, room, booking, customer =====
// router.use('/homestays', require('./homestay.routes'));
// router.use('/', require('./room.routes'));       // /room-types, /rooms
// router.use('/bookings', require('./booking.routes'));
// router.use('/customers', require('./customer.routes'));

// ===== Nhân – stay, service, housekeeping, payment, invoice =====
// router.use('/stays', require('./stay.routes'));
// router.use('/services', require('./service.routes'));
// router.use('/housekeeping', require('./housekeeping.routes'));
// router.use('/payments', require('./payment.routes'));
// router.use('/invoices', require('./invoice.routes'));

// ===== Nam – approval, transaction, report, staff, supply, handover =====
// router.use('/approvals', require('./approval.routes'));
// router.use('/', require('./transaction.routes')); // /transactions, /refunds
// router.use('/', require('./report.routes'));      // /reports, /dashboard
// router.use('/', require('./staff.routes'));       // /staff, /shift-assignments, /attendance
// router.use('/', require('./supply.routes'));      // /supplies, /supply-transactions, /supply-requests
// router.use('/handovers', require('./handover.routes'));

module.exports = router;
