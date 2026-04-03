const express = require('express');
const {
  createDepartment,
  listDepartments,
  createOfficer,
  getAllComplaints,
  getOfficers,
  getFlaggedAccounts,
} = require('../controllers/adminController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const router = express.Router();

router.post('/departments', auth, roleCheck(['admin']), createDepartment);
router.get('/departments', auth, roleCheck(['admin']), listDepartments);
router.post('/officers', auth, roleCheck(['admin']), createOfficer);
router.get('/officers', auth, roleCheck(['admin']), getOfficers);
router.get('/complaints', auth, roleCheck(['admin']), getAllComplaints);
router.get('/flagged', auth, roleCheck(['admin']), getFlaggedAccounts);

module.exports = router;
