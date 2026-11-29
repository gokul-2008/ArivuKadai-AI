export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Handle SQLite constraint errors cleanly
  if (err && typeof err.message === 'string' && err.message.includes('CHECK constraint failed')) {
    return res.status(400).json({
      error: 'Invalid data violates database constraints.',
    });
  }

  if (err && typeof err.message === 'string' && err.message.includes('FOREIGN KEY constraint failed')) {
    return res.status(404).json({
      error: 'Referenced customer does not exist.',
    });
  }

  console.error('[Server Error]', err);
  return res.status(500).json({
    error: 'An unexpected server error occurred.',
  });
}
