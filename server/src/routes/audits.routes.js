const router = require('express').Router();
const ctrl = require('../controllers/audits.controller');
const { requireAuth, requireRole } = require('../middleware/auth');
const { auditDocUpload } = require('../middleware/upload');

router.use(requireAuth);
router.get('/', ctrl.list);
router.post('/', requireRole('auditor', 'admin'), ctrl.create);
router.get('/:id', ctrl.getOne);
router.put('/:id', requireRole('auditor', 'admin'), ctrl.update);
router.patch('/:id/complete', requireRole('auditor', 'admin'), ctrl.complete);
router.post('/:id/documents', requireRole('auditor', 'admin'), auditDocUpload.single('file'), ctrl.uploadDocument);
router.delete('/:id/documents/:docId', requireRole('auditor', 'admin'), ctrl.deleteDocument);
router.post('/:id/checklist', requireRole('auditor', 'admin'), ctrl.submitChecklist);

// AI analyze & Q&A / Email routes (registered here, implemented in ai controller)
const aiCtrl = require('../controllers/ai.controller');
router.post('/:id/analyze', requireRole('auditor', 'admin'), aiCtrl.analyzeAudit);
router.post('/:id/ask', requireRole('auditor', 'manager', 'admin'), aiCtrl.askDocumentQuestion);
router.post('/:id/draft-email', requireRole('auditor', 'manager', 'admin'), aiCtrl.draftAuditEmail);
router.post('/:id/send-email', requireRole('auditor', 'manager', 'admin'), aiCtrl.sendAuditEmail);

module.exports = router;
