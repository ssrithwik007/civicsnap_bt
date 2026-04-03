const Complaint = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const { logActivity } = require('../utils/logger');

const getAssignedComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ officerId: req.user.id });
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const acceptComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    complaint.status = 'In Progress';
    complaint.officerId = req.user.id;
    await complaint.save();
    await logActivity(req.user.id, 'officer', 'Accepted complaint', complaint._id);
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const rejectComplaint = async (req, res) => {
  const { rejectionReason } = req.body;
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    complaint.status = 'Rejected';
    complaint.rejectionReason = rejectionReason;
    await complaint.save();
    await logActivity(req.user.id, 'officer', 'Rejected complaint', complaint._id, rejectionReason);

    // Simple flagging: if officer has rejected 3 or more complaints total, flag them
    try {
      const rejectCount = await ActivityLog.countDocuments({ actorId: req.user.id, action: 'Rejected complaint' });
      if (rejectCount >= 3) {
        await User.findByIdAndUpdate(req.user.id, { isFlagged: true });
      }
    } catch (e) {
      // don't block the main response on flagging errors
      console.error('Flagging check failed', e);
    }

    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const markResolved = async (req, res) => {
  // resolutionProofImage may come via file upload (req.file.path) or in body
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    complaint.status = 'Resolved';
    if (req.file && req.file.path) complaint.resolutionProofImage = req.file.path;
    else if (req.body.resolutionProofImage) complaint.resolutionProofImage = req.body.resolutionProofImage;
    await complaint.save();
    await logActivity(req.user.id, 'officer', 'Marked resolved', complaint._id);
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const transferComplaint = async (req, res) => {
  const { department } = req.body;
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    complaint.department = department;
    complaint.officerId = null;
    complaint.status = 'Pending';
    await complaint.save();
    await logActivity(req.user.id, 'officer', 'Transferred complaint', complaint._id, `To department ${department}`);
    res.json(complaint);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getAssignedComplaints, acceptComplaint, rejectComplaint, markResolved, transferComplaint };