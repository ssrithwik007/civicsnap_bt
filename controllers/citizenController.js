const Complaint = require('../models/Complaint');
const Review = require('../models/Review');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

const createComplaint = async (req, res) => {
  const { citizenType, description, category, department, latitude, longitude, mapsLink } = req.body;
  const imageUrl = req.file ? req.file.path : null;
  try {
    const complaint = new Complaint({
      citizenType,
      citizenId: req.user ? req.user.id : null,
      imageUrl,
      description,
      category,
      department,
      latitude,
      longitude,
      mapsLink,
    });
    await complaint.save();
    res.status(201).json(complaint);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const getMyComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ citizenId: req.user.id });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const submitReview = async (req, res) => {
  const { rating, feedback } = req.body;
  const imageUrl = req.file ? req.file.path : null;
  try {
    const review = new Review({
      complaintId: req.params.id,
      rating,
      feedback,
      imageUrl,
      createdBy: req.user.id,
    });
    await review.save();
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createComplaint, getMyComplaints, getComplaintById, submitReview, upload };