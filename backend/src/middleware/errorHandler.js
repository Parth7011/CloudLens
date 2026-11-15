/**
 * Global error handling middleware conforming to docs/API_SPEC.md error contracts.
 */
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const errorCode = err.errorCode || 'INTERNAL_ERROR';
  const requestId = req.headers['x-request-id'] || `req_${Date.now()}`;

  const response = {
    error: {
      code: errorCode,
      message: err.message || 'An unexpected internal error occurred',
      requestId
    }
  };

  if (err.details) {
    response.error.details = err.details;
  }

  // Only expose stack traces in local development
  if (process.env.NODE_ENV === 'development' && statusCode === 500) {
    response.error.stack = err.stack;
  }

  res.status(statusCode).json(response);
}
