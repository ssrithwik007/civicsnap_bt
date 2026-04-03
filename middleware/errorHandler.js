const multer = require('multer');
const { sendError } = require('../utils/httpErrors');

const errorHandler = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return sendError(res, 400, err.message || 'Upload failed.');
  }

  if (err?.message === 'Only JPG, JPEG, PNG, and PDF files are supported.') {
    return sendError(res, 400, err.message);
  }

  if (err?.name === 'ValidationError') {
    const validationMessage = Object.values(err.errors || {}).find((error) => error?.message)?.message;
    return sendError(res, 422, validationMessage || 'Some submitted details are invalid. Please review them and try again.');
  }

  if (err?.name === 'CastError') {
    return sendError(res, 400, 'One of the supplied IDs is invalid.');
  }

  console.error(err.stack);
  return sendError(res, 500, 'The server hit an unexpected error. Please try again.');
};

module.exports = errorHandler;
