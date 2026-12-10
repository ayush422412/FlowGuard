import { createAppError } from './errors.js';

function requireObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw createAppError('Request body must be a JSON object', 400);
  }
  return value;
}

function requireText(value, field, { min = 1, max, trim = true } = {}) {
  if (typeof value !== 'string') throw createAppError(`${field} must be text`, 400);
  const result = trim ? value.trim() : value;
  if (result.length < min || result.length > max) {
    throw createAppError(`${field} must be between ${min} and ${max} characters`, 400);
  }
  return result;
}

function requireEmail(value) {
  const email = requireText(value, 'Email', { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw createAppError('Email must be a valid email address', 400);
  return email;
}

function requireId(value, field) {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    throw createAppError(`${field} must be a valid ID`, 400);
  }
  return value;
}

export function validateRegistrationInput(value) {
  const body = requireObject(value);
  const name = requireText(body.name, 'Name', { max: 80 });
  const email = requireEmail(body.email);
  const password = requireText(body.password, 'Password', { min: 12, max: 72, trim: false });
  if (Buffer.byteLength(password, 'utf8') > 72) throw createAppError('Password cannot exceed 72 bytes', 400);
  return { name, email, password };
}

export function validateLoginInput(value) {
  const body = requireObject(value);
  const password = requireText(body.password, 'Password', { max: 72, trim: false });
  if (Buffer.byteLength(password, 'utf8') > 72) throw createAppError('Password cannot exceed 72 bytes', 400);
  return {
    email: requireEmail(body.email),
    password
  };
}

export function validateCreateProjectInput(value) {
  const body = requireObject(value);
  const result = { name: requireText(body.name, 'Project name', { max: 100 }) };
  if (body.description !== undefined) result.description = requireText(body.description, 'Description', { min: 0, max: 500 });
  return result;
}

export function validateUpdateProjectInput(value) {
  const body = requireObject(value);
  const result = {};
  if (body.name !== undefined) result.name = requireText(body.name, 'Project name', { max: 100 });
  if (body.description !== undefined) result.description = requireText(body.description, 'Description', { min: 0, max: 500 });
  if (Object.keys(result).length === 0) throw createAppError('Provide a project name or description to update', 400);
  return result;
}

export function validateCreateApiKeyInput(value) {
  const body = requireObject(value);
  const name = requireText(body.name, 'Key name', { max: 80 });
  const environment = body.environment ?? 'development';
  if (!['development', 'production'].includes(environment)) {
    throw createAppError('Environment must be development or production', 400);
  }
  let expiresAt;
  if (body.expiresAt !== undefined) {
    if (typeof body.expiresAt !== 'string' || !body.expiresAt.includes('T') || Number.isNaN(Date.parse(body.expiresAt))) {
      throw createAppError('Expiration must be a valid ISO date and time', 400);
    }
    expiresAt = body.expiresAt;
  }
  return { name, environment, ...(expiresAt ? { expiresAt } : {}) };
}

export function validateProjectIdParams(params) {
  return { id: requireId(params.id, 'Project ID') };
}

export function validateProjectAndKeyIdParams(params) {
  return { id: requireId(params.id, 'Project ID'), keyId: requireId(params.keyId, 'Key ID') };
}
