const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const auth = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', authController.login);

// POST /api/auth/change-password (authenticated)
router.post('/change-password', auth, authController.changePassword);

module.exports = router;
