/** An application error with an HTTP status suitable for returning to clients. */
export function createAppError(message, statusCode = 500) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function notFoundHandler(request, response, next) {
  const error = createAppError(`Route not found: ${request.method} ${request.path}`, 404);
  next(error);
}

/** Express error middleware. Avoid exposing stack traces or internal messages on server errors. */
export function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error);
  const statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  request.log?.[statusCode >= 500 ? 'error' : 'warn']({ err: error }, 'Request failed');
  response.status(statusCode).json({ error: statusCode >= 500 ? 'Internal server error' : error.message });
}
