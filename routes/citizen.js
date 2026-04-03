const express = require('express');
const {
  complaintUpload,
  createComplaint,
  getMyComplaints,
  getComplaintById,
  submitReview,
  upload,
} = require('../controllers/citizenController');
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const router = express.Router();

router.post('/complaints', optionalAuth, complaintUpload, createComplaint);
router.get('/complaints', auth, getMyComplaints);
router.get('/complaints/:id', auth, getComplaintById);
router.post('/complaints/:id/review', auth, upload.single('image'), submitReview);

module.exports = router;
