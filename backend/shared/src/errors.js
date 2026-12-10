export function createAppError(message, statusCode = 500) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export function notFoundHandler(request, response, next) {
  next(createAppError(`Route not found: ${request.method} ${request.path}`, 404));
}

export function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error);
  let statusCode = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  let message = error.message;
  if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with that value already exists';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body must be valid JSON';
  } else if (error.name === 'ValidationError' || error.name === 'CastError') {
    statusCode = 400;
    message = 'Request data is invalid';
  }
  request.log?.[statusCode >= 500 ? 'error' : 'warn']({ err: error }, 'Request failed');
  response.status(statusCode).json({ error: statusCode >= 500 ? 'Internal server error' : message });
}
