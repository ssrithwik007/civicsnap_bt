require('dotenv').config();
const connectDB = require('./config/database');
const Department = require('./models/Department');

const seedDepartments = async () => {
  await connectDB();
  const departments = [
    { name: 'Municipal / GHMC', description: 'Municipal services' },
    { name: 'Police', description: 'Law enforcement' },
    { name: 'Traffic Police', description: 'Traffic management' },
    { name: 'Revenue', description: 'Revenue department' },
    { name: 'Endowments', description: 'Religious endowments' },
    { name: 'Water Supply', description: 'Water services' },
    { name: 'Electricity', description: 'Power supply' },
    { name: 'Health', description: 'Health services' },
    { name: 'Education', description: 'Education department' },
    { name: 'Rural Development', description: 'Rural development' },
  ];

  for (const dept of departments) {
    const existing = await Department.findOne({ name: dept.name });
    if (!existing) {
      await Department.create(dept);
      console.log(`Created department: ${dept.name}`);
    }
  }

  console.log('Seeding complete');
  process.exit();
};

seedDepartments();