const router = require('express').Router();
const { login, me, changePassword } = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');

router.post('/login', login);
router.get('/me', requireAuth, me);
router.post('/change-password', requireAuth, changePassword);
router.post('/logout', requireAuth, (req, res) => res.json({ success: true, message: 'Logged out' }));

module.exports = router;
