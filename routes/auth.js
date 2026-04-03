const express = require('express');
const { loginByRole, registerCitizen, loginCitizen } = require('../controllers/authController');
const router = express.Router();

router.post('/officer/login', loginByRole('officer'));
router.post('/admin/login', loginByRole('admin'));
router.post('/citizen/login', loginCitizen);
router.post('/citizen/register', registerCitizen);

module.exports = router;
