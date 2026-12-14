/**
 * 404 handler for unknown routes.
 */
export function notFoundHandler(req, res) {
  const requestId = req.headers['x-request-id'] || `req_${Date.now()}`;
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Cannot ${req.method} ${req.originalUrl}`,
      requestId
    }
  });
}
