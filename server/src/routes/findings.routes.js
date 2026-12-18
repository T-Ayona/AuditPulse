const router = require('express').Router();
const ctrl = require('../controllers/findings.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', ctrl.list);
router.post('/', requireRole('auditor', 'admin'), ctrl.create);
router.get('/:id', ctrl.getOne);
router.put('/:id', requireRole('auditor', 'admin'), ctrl.update);
router.patch('/:id/confirm', requireRole('auditor', 'admin'), ctrl.confirm);
router.delete('/:id', requireRole('auditor', 'admin'), ctrl.deleteFinding);

module.exports = router;
