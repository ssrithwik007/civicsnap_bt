require('dotenv').config();
const connectDB = require('./config/database');
const User = require('./models/User');
const bcrypt = require('bcryptjs');

const createAdmin = async () => {
  await connectDB();
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('admin123', salt);
  const admin = new User({
    role: 'admin',
    name: 'Admin User',
    email: 'admin@example.com',
    passwordHash,
    isActive: true,
  });
  await admin.save();
  console.log('Admin user created: admin@example.com / admin123');
  process.exit();
};

createAdmin();