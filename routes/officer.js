const express = require('express');
const { getAssignedComplaints, acceptComplaint, rejectComplaint, markResolved, transferComplaint } = require('../controllers/officerController');
const auth = require('../middleware/auth');
const roleCheck = require('../middleware/roleCheck');
const router = express.Router();

router.get('/complaints', auth, roleCheck(['officer']), getAssignedComplaints);
router.put('/complaints/:id/accept', auth, roleCheck(['officer']), acceptComplaint);
router.put('/complaints/:id/reject', auth, roleCheck(['officer']), rejectComplaint);
router.put('/complaints/:id/resolve', auth, roleCheck(['officer']), markResolved);
router.put('/complaints/:id/transfer', auth, roleCheck(['officer']), transferComplaint);

// Alias routes matching API spec: /api/officer/accept/:id etc.
router.put('/accept/:id', auth, roleCheck(['officer']), acceptComplaint);
router.put('/reject/:id', auth, roleCheck(['officer']), rejectComplaint);
router.put('/resolve/:id', auth, roleCheck(['officer']), uploadIfNeeded, markResolved);
router.put('/transfer/:id', auth, roleCheck(['officer']), transferComplaint);

// small helper: accept optional file on resolve
function uploadIfNeeded(req, res, next) {
	// Lazy-load multer from citizen controller to avoid duplication
	const { upload } = require('../controllers/citizenController');
	return upload.single('image')(req, res, next);
}

module.exports = router;