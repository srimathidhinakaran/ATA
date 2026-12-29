const errorHandler = (err, req, res, _next) => {
  console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);

  // MongoDB duplicate key
  if (err.code === 11000) {
    const keyPattern = err.keyPattern || {};
    if (keyPattern.vehicleId && keyPattern.journeyDateStr) {
      return res.status(409).json({
        success: false,
        message: 'This vehicle is already booked for the selected journey date.',
      });
    }
    if (keyPattern.driverId && keyPattern.journeyDateStr) {
      return res.status(409).json({
        success: false,
        message: 'This driver is already assigned to another journey on the selected date.',
      });
    }
    const field = Object.keys(err.keyValue || {})[0] || 'record';
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${field}. A record with this value already exists.`,
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({
      success: false,
      message: errors[0]?.message || 'Validation error',
      errors,
    });
  }

  // CastError
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path}`,
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};

module.exports = errorHandler;
