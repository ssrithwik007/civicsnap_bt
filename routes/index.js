const express = require('express');
const { listDepartments } = require('../controllers/adminController');
const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'OK' });
});

router.get('/departments', listDepartments);

module.exports = router;
