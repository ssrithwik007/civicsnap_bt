const express = require('express');
const { loginByRole, registerCitizen, loginCitizen } = require('../controllers/authController');
const router = express.Router();

// Alias endpoints matching requested API naming
router.post('/auth/officer-login', loginByRole('officer'));
router.post('/auth/admin-login', loginByRole('admin'));
router.post('/auth/citizen-login', loginCitizen);
router.post('/auth/citizen-register', registerCitizen);

module.exports = router;
