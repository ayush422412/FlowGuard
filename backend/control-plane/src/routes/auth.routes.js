import { Router } from 'express';
import { validateLoginInput, validateRegistrationInput } from '@flowguard/shared';
import { createAuthController } from '../controllers/auth.controller.js';
import { createAuthMiddleware } from '../middlewares/auth.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';

export function createAuthRoutes(authService) {
  const router = Router();
  const controller = createAuthController(authService);
  const requireAuthentication = createAuthMiddleware(authService.verifyAccessToken);
  router.post('/register', validateBody(validateRegistrationInput), asyncHandler(controller.register));
  router.post('/login', validateBody(validateLoginInput), asyncHandler(controller.login));
  router.get('/me', requireAuthentication, asyncHandler(controller.getMe));
  return router;
}

export default createAuthRoutes;
