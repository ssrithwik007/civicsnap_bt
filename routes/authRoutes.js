const express = require('express');
const { login } = require('../controllers/authController');
const router = express.Router();

// Alias endpoints matching requested API naming
router.post('/auth/officer-login', login);
router.post('/auth/admin-login', login);

module.exports = router;
