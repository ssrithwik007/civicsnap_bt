const { sendError } = require('../utils/httpErrors');

const roleCheck = (roles) => {
  return (req, res, next) => {
    if (!req.user?.role) {
      return sendError(res, 401, 'Please sign in to continue.');
    }

    if (!roles.includes(req.user.role)) {
      return sendError(res, 403, 'You do not have permission to access this resource.');
    }
    next();
  };
};

module.exports = roleCheck;
