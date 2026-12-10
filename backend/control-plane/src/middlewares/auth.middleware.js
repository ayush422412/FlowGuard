import { createAppError } from '@flowguard/shared';
import { verifyAccessToken as defaultVerifyAccessToken } from '../services/auth.service.js';

export function createAuthMiddleware(verifyAccessToken = defaultVerifyAccessToken) {
  return function requireAuthentication(request, response, next) {
  const authorization = request.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return next(createAppError('Authentication is required', 401));
  const token = authorization.slice('Bearer '.length).trim();
  if (!token) return next(createAppError('Authentication is required', 401));
  try {
    const claims = verifyAccessToken(token);
    request.user = { id: claims.sub, email: claims.email };
    return next();
  } catch {
    return next(createAppError('Access token is invalid or expired', 401));
  }
  };
}
