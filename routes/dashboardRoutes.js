const express = require('express');
const dashboard = require('../controllers/dashboardController');
const { ensureAuth } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/', ensureAuth, dashboard.index);

module.exports = router;
