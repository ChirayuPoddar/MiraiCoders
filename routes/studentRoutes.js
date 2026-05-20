const express = require('express');
const student = require('../controllers/studentController');
const { ensureAuth } = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(ensureAuth, requireRole('Student'));

router.get('/dashboard', student.dashboard);
router.post('/sync', student.sync);
router.get('/profile', student.profile);
router.put('/profile', student.updateProfile);
router.get('/contests', student.contests);
router.get('/analytics', student.analytics);
router.get('/settings', student.settings);
router.get('/compare', student.compare);

module.exports = router;
