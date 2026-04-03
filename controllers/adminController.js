const Department = require('../models/Department');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const bcrypt = require('bcryptjs');

const createDepartment = async (req, res) => {
  const { name, description } = req.body;
  try {
    const department = new Department({ name, description });
    await department.save();
    res.status(201).json(department);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const listDepartments = async (req, res) => {
  try {
    const departments = await Department.find();
    res.json(departments);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const createOfficer = async (req, res) => {
  const { name, email, password, department } = req.body;

  try {
    // Check department exists
    const deptExists = await Department.findById(department);

    if (!deptExists) {
      return res.status(400).json({
        message: 'Department not found'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create officer
    const officer = new User({
      role: 'officer',
      name,
      email,
      passwordHash,
      department
    });

    await officer.save();

    res.status(201).json(officer);

  } catch (err) {

    console.error(err);   // VERY IMPORTANT

    res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};

const getAllComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find().populate('department').populate('officerId');
    res.json(complaints);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const getFlaggedAccounts = async (req, res) => {
  try {
    const users = await User.find({ isFlagged: true });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createDepartment, listDepartments, createOfficer, getAllComplaints, getFlaggedAccounts };