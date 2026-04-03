const express = require('express');
const { login } = require('../controllers/authController');
const router = express.Router();

router.post('/officer/login', login);
router.post('/admin/login', login);

module.exports = router;