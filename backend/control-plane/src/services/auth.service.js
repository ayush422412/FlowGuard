import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createAppError } from '@flowguard/shared';
import { getAuthConfig } from '../config/auth.js';
import * as defaultUserRepository from '../repositories/user.repository.js';

const SALT_ROUNDS = 12;

export function createAuthService(userRepository = defaultUserRepository) {
  function createToken(user) {
    const { secret, expiresIn } = getAuthConfig();
    return jwt.sign({ email: user.email }, secret, { subject: user.id, expiresIn, algorithm: 'HS256' });
  }

  function toPublicUser(user) {
    return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
  }

  async function registerDeveloper(data) {
    if (await userRepository.findUserByEmail(data.email)) throw createAppError('Email is already registered', 409);
    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    const user = await userRepository.createUser({ name: data.name, email: data.email, passwordHash });
    return { user: toPublicUser(user), token: createToken(user) };
  }

  async function loginDeveloper(data) {
    const user = await userRepository.findUserByEmail(data.email);
    const passwordMatches = user ? await bcrypt.compare(data.password, user.passwordHash) : false;
    if (!passwordMatches) throw createAppError('Email or password is incorrect', 401);
    return { user: toPublicUser(user), token: createToken(user) };
  }

  async function getDeveloperProfile(userId) {
    const user = await userRepository.findPublicUserById(userId);
    if (!user) throw createAppError('User account was not found', 404);
    return toPublicUser(user);
  }

  function verifyAccessToken(token) {
    const { secret } = getAuthConfig();
    return jwt.verify(token, secret, { algorithms: ['HS256'] });
  }

  return { registerDeveloper, loginDeveloper, getDeveloperProfile, verifyAccessToken };
}

const defaultAuthService = createAuthService();
export const { registerDeveloper, loginDeveloper, getDeveloperProfile, verifyAccessToken } = defaultAuthService;
