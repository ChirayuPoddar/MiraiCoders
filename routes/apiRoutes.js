const express = require('express');
const api = require('../controllers/apiController');
const { ensureAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.use(ensureAuth);
router.get('/leaderboard', api.leaderboard);
router.get('/compare', api.compare);
router.get('/validate-handles', api.validateHandles);
router.post('/sync/:id', api.sync);

module.exports = router;
