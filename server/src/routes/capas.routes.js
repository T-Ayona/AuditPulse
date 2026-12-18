const router = require('express').Router();
const ctrl = require('../controllers/capas.controller');
const { requireAuth, requireRole } = require('../middleware/auth');
const { evidenceUpload } = require('../middleware/upload');

router.use(requireAuth);
router.get('/my', requireRole('employee'), ctrl.myCapas);
router.get('/', requireRole('manager', 'admin', 'auditor'), ctrl.list);
router.post('/', requireRole('manager', 'admin'), ctrl.create);
router.get('/:id', ctrl.getOne);
router.put('/:id', requireRole('manager', 'admin'), ctrl.update);
router.post('/:id/evidence', requireRole('employee', 'manager', 'admin'), evidenceUpload.single('file'), ctrl.uploadEvidence);
router.patch('/:id/submit', requireRole('employee'), ctrl.submit);
router.patch('/:id/approve', requireRole('manager', 'admin'), ctrl.approve);
router.patch('/:id/reject', requireRole('manager', 'admin'), ctrl.reject);

module.exports = router;
