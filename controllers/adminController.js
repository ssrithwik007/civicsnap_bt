const Department = require('../models/Department');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const bcrypt = require('bcryptjs');
const { handleControllerError, sendError } = require('../utils/httpErrors');

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

const createDepartment = async (req, res) => {
  const name = String(req.body.name || req.body.departmentName || '').trim();
  const description = String(req.body.description || '').trim();

  try {
    if (!name) {
      return sendError(res, 400, 'Please enter a department name.');
    }

    const duplicateDepartment = await Department.findOne({ name });
    if (duplicateDepartment) {
      return sendError(res, 409, 'That department already exists.');
    }

    const department = new Department({ name, description });
    await department.save();
    res.status(201).json(department);
  } catch (err) {
    handleControllerError(res, err, 'Unable to create the department right now. Please try again.');
  }
};

const listDepartments = async (req, res) => {
  try {
    const departments = await Department.find({ isActive: true }).sort({ name: 1 });
    res.json(departments);
  } catch (err) {
    handleControllerError(res, err, 'Unable to load departments right now. Please try again.');
  }
};

const createOfficer = async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || '');
  const department = req.body.department || req.body.departmentId;

  try {
    if (!name || !email || !password || !department) {
      return sendError(res, 400, 'Name, email, password, and department are required to create an officer.');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return sendError(res, 400, 'Please enter a valid officer email address.');
    }

    if (password.length < 6) {
      return sendError(res, 400, 'Officer passwords must be at least 6 characters long.');
    }

    const deptExists = await Department.findById(department);

    if (!deptExists) {
      return sendError(res, 404, 'The selected department was not found.');
    }

    const existingUser = await User.findOne({ email }).select('role');
    if (existingUser) {
      if (existingUser.role === 'officer') {
        return sendError(res, 409, 'That officer email is already in use.');
      }

      return sendError(res, 409, `That email is already linked to an existing ${existingUser.role} account.`);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const officer = new User({
      role: 'officer',
      name,
      email,
      passwordHash,
      department,
    });

    await officer.save();
    const savedOfficer = await User.findById(officer._id).populate('department', 'name');
    res.status(201).json(savedOfficer);
  } catch (err) {
    handleControllerError(res, err, 'Unable to create the officer right now. Please try again.');
  }
};

const getAllComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .populate('department', 'name')
      .populate('officerId', 'name email')
      .populate('citizenId', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    handleControllerError(res, err, 'Unable to load complaints right now. Please try again.');
  }
};

const getOfficers = async (req, res) => {
  try {
    const officers = await User.find({ role: 'officer', isActive: true })
      .populate('department', 'name')
      .sort({ createdAt: -1 });
    res.json(officers);
  } catch (err) {
    handleControllerError(res, err, 'Unable to load officers right now. Please try again.');
  }
};

const getFlaggedAccounts = async (req, res) => {
  try {
    const users = await User.find({ isFlagged: true }).populate('department', 'name');
    res.json(users);
  } catch (err) {
    handleControllerError(res, err, 'Unable to load flagged accounts right now. Please try again.');
  }
};

module.exports = {
  createDepartment,
  listDepartments,
  createOfficer,
  getAllComplaints,
  getOfficers,
  getFlaggedAccounts,
};
