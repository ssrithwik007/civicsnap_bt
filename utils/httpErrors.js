const FRIENDLY_FIELD_LABELS = {
  email: 'email address',
  phone: 'mobile number',
  department: 'department',
  complaintId: 'complaint',
  createdBy: 'user',
  citizenId: 'citizen',
  officerId: 'officer',
};

function sendError(res, status, message, extra = {}) {
  return res.status(status).json({ message, ...extra });
}

function getFirstValidationMessage(error) {
  const validationErrors = Object.values(error?.errors || {});
  return validationErrors.find((item) => item?.message)?.message || '';
}

function getFriendlyFieldName(fieldName) {
  return FRIENDLY_FIELD_LABELS[fieldName] || fieldName || 'value';
}

function buildDuplicateMessage(error) {
  const duplicateField = Object.keys(error?.keyValue || {})[0];
  const friendlyField = getFriendlyFieldName(duplicateField);

  if (friendlyField === 'department') {
    return 'That department already exists.';
  }

  return `That ${friendlyField} is already in use.`;
}

function handleControllerError(
  res,
  error,
  fallbackMessage = 'The server hit an unexpected error. Please try again.',
) {
  console.error(error);

  if (error?.statusCode && error?.message) {
    return sendError(res, error.statusCode, error.message);
  }

  if (error?.name === 'ValidationError') {
    return sendError(
      res,
      422,
      getFirstValidationMessage(error) || 'Some submitted details are invalid. Please review them and try again.',
    );
  }

  if (error?.name === 'CastError') {
    return sendError(res, 400, `The ${getFriendlyFieldName(error.path)} you entered is invalid.`);
  }

  if (error?.code === 11000) {
    return sendError(res, 409, buildDuplicateMessage(error));
  }

  return sendError(res, 500, fallbackMessage);
}

module.exports = {
  handleControllerError,
  sendError,
};
