// Dùng /reports và /dashboard. Gắn trong routes/index.js: router.use('/', require('./report.routes'));
const router = require('express').Router();
const auth = require('../middlewares/auth');
const can = require('../middlewares/can');
const validate = require('../middlewares/validate');
const P = require('../constants/permissions');
const schema = require('../validators/report.schema');
const ctrl = require('../controllers/report.controller');

router.get('/reports/revenue', auth, can(P.BAO_CAO, 'XEM'), validate(schema.period, 'query'), ctrl.revenue);
router.get('/reports/tax', auth, can(P.BAO_CAO, 'XEM'), validate(schema.period, 'query'), ctrl.tax);
router.post('/reports/tax', auth, can(P.BAO_CAO, 'THEM'), validate(schema.saveTax), ctrl.saveTax);
router.get('/reports/occupancy', auth, can(P.BAO_CAO, 'XEM'), validate(schema.occupancyQuery, 'query'), ctrl.occupancy);
router.get('/dashboard', auth, can(P.BAO_CAO, 'XEM'), validate(schema.dashboardQuery, 'query'), ctrl.dashboard);

module.exports = router;
