const express = require('express');
const auth = require('../controllers/authController');
const { ensureGuest } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', (req, res) => res.redirect('/dashboard'));
router.get('/login', ensureGuest, auth.showLogin);
router.post('/login', ensureGuest, auth.login);
router.get('/register', ensureGuest, auth.showRegister);
router.post('/register', ensureGuest, auth.register);
router.post('/logout', auth.logout);

module.exports = router;
