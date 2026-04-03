const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const connectDB = require('./config/database');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Connect Database
connectDB();

// Init Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ extended: false }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
// alias auth routes that match API spec
app.use('/api', require('./routes/authRoutes'));
app.use('/api/citizen', require('./routes/citizen'));
app.use('/api/officer', require('./routes/officer'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/analytics', require('./routes/analytics'));
// complaint and review endpoints at /api/complaints and /api/reviews
app.use('/api', require('./routes/complaintRoutes'));
app.use('/api', require('./routes/index'));

// Error Handler
app.use(errorHandler);

module.exports = app;
