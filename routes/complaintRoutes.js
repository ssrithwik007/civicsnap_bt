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

// Citizen-facing complaint endpoints (matches frontend expectations and API spec)
// POST /api/complaints  (guest or registered)
router.post('/complaints', optionalAuth, complaintUpload, createComplaint);

// GET /api/complaints  (requires auth; returns complaints for logged-in citizen)
router.get('/complaints', auth, getMyComplaints);

// GET /api/complaints/:id
router.get('/complaints/:id', auth, getComplaintById);

// POST /api/reviews  (body: complaintId, rating, feedback) - optional image
router.post('/reviews', auth, upload.single('image'), async (req, res) => {
  // reuse submitReview: it expects req.params.id; support complaintId in body
  if (!req.body.complaintId) return res.status(400).json({ message: 'Complaint ID is required to submit a review.' });
  // attach params and call handler
  req.params.id = req.body.complaintId;
  return submitReview(req, res);
});

module.exports = router;
