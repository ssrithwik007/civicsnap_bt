const jwt = require('jsonwebtoken');
const { sendError } = require('../utils/httpErrors');

const auth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return sendError(res, 401, 'Please sign in to continue.');
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return sendError(res, 401, 'Your session has expired. Please sign in again.');
    }

    return sendError(res, 401, 'Your session is no longer valid. Please sign in again.');
  }
};

module.exports = auth;
