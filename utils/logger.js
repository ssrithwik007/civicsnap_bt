const logActivity = async (actorId, actorRole, action, complaintId = null, details = '') => {
  const ActivityLog = require('../models/ActivityLog');
  const log = new ActivityLog({
    actorId,
    actorRole,
    action,
    complaintId,
    details,
  });
  await log.save();
};

module.exports = { logActivity };