import { Router } from 'express';
import { createProjectController } from '../controllers/project.controller.js';
import { createAuthMiddleware } from '../middlewares/auth.middleware.js';
import { validateBody, validateParams } from '../middlewares/validate.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';
import { validateCreateApiKeyInput, validateCreateProjectInput, validateProjectAndKeyIdParams, validateProjectIdParams, validateUpdateProjectInput } from '@flowguard/shared';

export function createProjectRoutes(projectService, verifyAccessToken) {
  const router = Router();
  const controller = createProjectController(projectService);
  router.use(createAuthMiddleware(verifyAccessToken));
  router.post('/', validateBody(validateCreateProjectInput), asyncHandler(controller.create));
  router.get('/', asyncHandler(controller.list));
  router.get('/:id', validateParams(validateProjectIdParams), asyncHandler(controller.get));
  router.patch('/:id', validateParams(validateProjectIdParams), validateBody(validateUpdateProjectInput), asyncHandler(controller.update));
  router.delete('/:id', validateParams(validateProjectIdParams), asyncHandler(controller.remove));
  router.post('/:id/keys', validateParams(validateProjectIdParams), validateBody(validateCreateApiKeyInput), asyncHandler(controller.createKey));
  router.get('/:id/keys', validateParams(validateProjectIdParams), asyncHandler(controller.listKeys));
  router.delete('/:id/keys/:keyId', validateParams(validateProjectAndKeyIdParams), asyncHandler(controller.revokeKey));
  return router;
}

export default createProjectRoutes;
