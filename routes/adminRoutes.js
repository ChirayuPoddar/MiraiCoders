const express = require('express');
const admin = require('../controllers/adminController');
const { ensureAuth } = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

const router = express.Router();
router.use(ensureAuth, requireRole('Admin'));

router.get('/dashboard', admin.dashboard);
router.get('/students', admin.students);
router.get('/students/new', admin.manageStudent);
router.post('/students', admin.saveStudent);
router.get('/students/:id/edit', admin.manageStudent);
router.put('/students/:id', admin.saveStudent);
router.delete('/students/:id', admin.deleteStudent);
router.post('/students/:id/sync', admin.syncStudent);
router.get('/leaderboard', admin.leaderboard);
router.get('/compare', admin.compare);
router.get('/contests', admin.contests);
router.get('/reports', admin.reports);
router.get('/reports/export.csv', admin.exportCsv);
router.get('/settings', admin.settings);
router.post('/sync-all', admin.syncAll);

router.get('/admins', admin.admins);
router.get('/admins/new', admin.manageAdmin);
router.post('/admins', admin.saveAdmin);
router.get('/admins/:id/edit', admin.manageAdmin);
router.put('/admins/:id', admin.saveAdmin);
router.delete('/admins/:id', admin.deleteAdmin);


module.exports = router;
