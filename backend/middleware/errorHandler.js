const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return res.status(400).json({
      success: false,
      message: errors.length > 0 ? errors[0].message : 'Validation failed.',
      errors,
    });
  }

  if (err.code === 11000) {
    const duplicateField = err.keyPattern ? Object.keys(err.keyPattern)[0] : 'record';
    return res.status(409).json({
      success: false,
      message: `A record with this ${duplicateField} already exists.`,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value provided for ${err.path || 'identifier'}.`,
    });
  }

  if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message || 'Request failed.',
    });
  }

  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred. Please try again later.',
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
