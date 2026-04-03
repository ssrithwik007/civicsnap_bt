require('dotenv').config();
const connectDB = require('./config/database');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
const Department = require('./models/Department');

const createAdmin = async () => {
  await connectDB();

  try {
    // Get any existing department
    const dept = await Department.findOne();

    if (!dept) {
      console.log("❌ No departments found. Run seed.js first.");
      process.exit();
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('admin123', salt);

    const admin = new User({
      role: 'admin',
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash,
      isActive: true,
      department: dept._id   // ✅ FIX HERE
    });

    await admin.save();

    console.log('✅ Admin user created: admin@example.com / admin123');

  } catch (err) {
    console.error(err);
  }

  process.exit();
};

createAdmin();