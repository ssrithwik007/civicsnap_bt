const express = require('express');
const { createComplaint, getMyComplaints, getComplaintById, submitReview, upload } = require('../controllers/citizenController');
const auth = require('../middleware/auth');
const router = express.Router();

router.post('/complaints', upload.single('image'), createComplaint);
router.get('/complaints', auth, getMyComplaints);
router.get('/complaints/:id', auth, getComplaintById);
router.post('/complaints/:id/review', auth, upload.single('image'), submitReview);

module.exports = router;