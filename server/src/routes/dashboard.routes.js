const router = require('express').Router();
const ctrl = require('../controllers/dashboard.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/stats', ctrl.stats);
router.get('/charts/findings-by-dept', requireRole('admin', 'manager', 'auditor'), ctrl.findingsByDept);
router.get('/charts/capa-status', requireRole('admin', 'manager', 'auditor'), ctrl.capaStatusDist);
router.get('/charts/audits-over-time', requireRole('admin', 'manager', 'auditor'), ctrl.auditsOverTime);
router.get('/charts/severity-breakdown', requireRole('admin', 'manager', 'auditor'), ctrl.severityBreakdown);
router.get('/overdue-capas', requireRole('admin', 'manager', 'auditor'), ctrl.overdueCapas);
router.get('/recurring-findings', ctrl.recurringFindings);

module.exports = router;
