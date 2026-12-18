const router = require('express').Router();
const ctrl = require('../controllers/users.controller');
const { requireAuth, requireRole } = require('../middleware/auth');

router.use(requireAuth, requireRole('admin'));
router.get('/', ctrl.listUsers);
router.post('/', ctrl.createUser);
router.get('/:id', ctrl.getUser);
router.put('/:id', ctrl.updateUser);
router.patch('/:id/deactivate', ctrl.deactivateUser);
router.patch('/:id/reactivate', ctrl.reactivateUser);

module.exports = router;
