const errorHandler = (err, req, res, next) => {
  console.error('[Error Handler]', err);

  // MySQL Duplicate Entry
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      message: 'A record with duplicate unique fields already exists in the database.'
    });
  }

  // MySQL Foreign Key Constraint Failed
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    return res.status(400).json({
      success: false,
      message: 'Invalid foreign key reference or referenced record cannot be deleted.'
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = {
  errorHandler
};
