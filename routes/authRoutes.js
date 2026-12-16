const router = require('express').Router();
const auth = require('../controllers/authController');
const { requireLogin } = require('../middleware/auth');

router.get('/register', auth.registerForm);
router.post('/register', auth.register);
router.get('/login', auth.loginForm);
router.post('/login', auth.login);
router.post('/logout', auth.logout);
router.get('/profile', requireLogin, auth.profile);

module.exports = router;
