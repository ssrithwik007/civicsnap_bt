const Complaint = require('../models/Complaint');
const ActivityLog = require('../models/ActivityLog');
const User = require('../models/User');
const Department = require('../models/Department');
const { logActivity } = require('../utils/logger');
const { COMPLAINT_POPULATE } = require('./citizenController');
const { handleControllerError, sendError } = require('../utils/httpErrors');

function isClosedComplaint(complaint) {
  return complaint?.status === 'Resolved' || complaint?.status === 'Rejected';
}

function officerHasComplaintAccess(complaint, officer) {
  const complaintDepartment = complaint?.department?.toString?.() || String(complaint?.department || '');
  const officerDepartment = officer?.department?.toString?.() || String(officer?.department || '');
  const assignedOfficer = complaint?.officerId?.toString?.() || String(complaint?.officerId || '');

  return assignedOfficer === officer.id || (!assignedOfficer && complaintDepartment && complaintDepartment === officerDepartment);
}

function complaintOwnedByAnotherOfficer(complaint, officerId) {
  const assignedOfficer = complaint?.officerId?.toString?.() || String(complaint?.officerId || '');
  return Boolean(assignedOfficer && assignedOfficer !== officerId);
}

const getAssignedComplaints = async (req, res) => {
  try {
    const officer = await User.findById(req.user.id);
    if (!officer) {
      return sendError(res, 404, 'Officer not found.');
    }

    if (!officer.department) {
      return sendError(res, 403, 'Your officer account is missing a department assignment.');
    }

    const complaints = await Complaint.find({
      $or: [
        { officerId: req.user.id },
        { department: officer.department, officerId: null, status: 'Pending' },
      ],
    })
      .populate(COMPLAINT_POPULATE)
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    handleControllerError(res, err, 'Unable to load assigned complaints right now. Please try again.');
  }
};

const acceptComplaint = async (req, res) => {
  try {
    const officer = await User.findById(req.user.id).select('department');
    if (!officer) {
      return sendError(res, 404, 'Officer not found.');
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return sendError(res, 404, 'Complaint not found.');
    }

    if (!officerHasComplaintAccess(complaint, { ...officer.toObject(), id: req.user.id })) {
      return sendError(res, 403, 'You can only accept complaints from your own department.');
    }

    if (complaintOwnedByAnotherOfficer(complaint, req.user.id)) {
      return sendError(res, 409, 'This complaint has already been accepted by another officer.');
    }

    if (isClosedComplaint(complaint)) {
      return sendError(res, 409, 'This complaint is already closed.');
    }

    complaint.status = 'In Progress';
    complaint.officerId = req.user.id;
    await complaint.save();
    await logActivity(req.user.id, 'officer', 'Accepted complaint', complaint._id);
    res.json(complaint);
  } catch (err) {
    handleControllerError(res, err, 'Unable to accept the complaint right now. Please try again.');
  }
};

const rejectComplaint = async (req, res) => {
  const rejectionReason = String(req.body.rejectionReason || '').trim();
  try {
    const officer = await User.findById(req.user.id).select('department');
    if (!officer) {
      return sendError(res, 404, 'Officer not found.');
    }

    if (!rejectionReason) {
      return sendError(res, 400, 'Please add a rejection reason before rejecting this complaint.');
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return sendError(res, 404, 'Complaint not found.');
    }

    if (!officerHasComplaintAccess(complaint, { ...officer.toObject(), id: req.user.id })) {
      return sendError(res, 403, 'You can only reject complaints assigned to your department.');
    }

    if (complaintOwnedByAnotherOfficer(complaint, req.user.id)) {
      return sendError(res, 409, 'This complaint is already being handled by another officer.');
    }

    if (isClosedComplaint(complaint)) {
      return sendError(res, 409, 'This complaint is already closed.');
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
    handleControllerError(res, err, 'Unable to reject the complaint right now. Please try again.');
  }
};

const markResolved = async (req, res) => {
  try {
    const officer = await User.findById(req.user.id).select('department');
    if (!officer) {
      return sendError(res, 404, 'Officer not found.');
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return sendError(res, 404, 'Complaint not found.');
    }

    if (!officerHasComplaintAccess(complaint, { ...officer.toObject(), id: req.user.id })) {
      return sendError(res, 403, 'You can only resolve complaints assigned to your department.');
    }

    if (complaintOwnedByAnotherOfficer(complaint, req.user.id)) {
      return sendError(res, 409, 'This complaint is already being handled by another officer.');
    }

    if (isClosedComplaint(complaint)) {
      return sendError(res, 409, 'This complaint is already closed.');
    }

    complaint.status = 'Resolved';
    if (req.file && req.file.path) complaint.resolutionProofImage = req.file.path;
    else if (req.body.resolutionProofImage) complaint.resolutionProofImage = req.body.resolutionProofImage;
    complaint.officerId = req.user.id;
    await complaint.save();
    await logActivity(req.user.id, 'officer', 'Marked resolved', complaint._id);
    res.json(complaint);
  } catch (err) {
    handleControllerError(res, err, 'Unable to mark the complaint as resolved right now. Please try again.');
  }
};

const transferComplaint = async (req, res) => {
  const department = req.body.department || req.body.departmentId;
  try {
    const officer = await User.findById(req.user.id).select('department');
    if (!officer) {
      return sendError(res, 404, 'Officer not found.');
    }

    if (!department) {
      return sendError(res, 400, 'Please select a department before transferring this complaint.');
    }

    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return sendError(res, 404, 'Complaint not found.');
    }

    if (!officerHasComplaintAccess(complaint, { ...officer.toObject(), id: req.user.id })) {
      return sendError(res, 403, 'You can only transfer complaints assigned to your department.');
    }

    if (complaintOwnedByAnotherOfficer(complaint, req.user.id)) {
      return sendError(res, 409, 'This complaint is already being handled by another officer.');
    }

    if (isClosedComplaint(complaint)) {
      return sendError(res, 409, 'Closed complaints cannot be transferred.');
    }

    if (String(complaint.department) === String(department)) {
      return sendError(res, 409, 'Please choose a different department for the transfer.');
    }

    const nextDepartment = await Department.findById(department).select('_id');
    if (!nextDepartment) {
      return sendError(res, 404, 'The selected department was not found.');
    }

    complaint.department = department;
    complaint.officerId = null;
    complaint.status = 'Pending';
    await complaint.save();
    await logActivity(req.user.id, 'officer', 'Transferred complaint', complaint._id, `To department ${department}`);
    res.json(complaint);
  } catch (err) {
    handleControllerError(res, err, 'Unable to transfer the complaint right now. Please try again.');
  }
};

module.exports = { getAssignedComplaints, acceptComplaint, rejectComplaint, markResolved, transferComplaint };
