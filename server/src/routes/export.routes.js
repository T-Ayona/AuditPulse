const router = require('express').Router();
const ctrl = require('../controllers/export.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/audits/:id/pdf', requireRole('admin', 'manager', 'auditor'), ctrl.exportAuditPDF);
router.get('/audits/:id/docx', requireRole('admin', 'manager', 'auditor'), ctrl.exportAuditDOCX);
router.get('/audits/:id/xlsx', requireRole('admin', 'manager', 'auditor'), ctrl.exportAuditXLSX);
router.get('/capas/csv', requireRole('admin', 'manager'), ctrl.exportCapasCSV);

module.exports = router;
