import { createAppError } from '@flowguard/shared';

export function validateBody(validate) {
  return (request, response, next) => {
    try { request.body = validate(request.body); }
    catch (error) { return next(error); }
    return next();
  };
}

export function validateParams(validate) {
  return (request, response, next) => {
    try { request.params = validate(request.params); }
    catch (error) { return next(error); }
    return next();
  };
}
