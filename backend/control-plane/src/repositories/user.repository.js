import { User } from '../models/user.model.js';

export function findUserByEmail(email) {
  return User.findOne({ email }).select('+passwordHash');
}

export function createUser(data) {
  return User.create(data);
}

export function findPublicUserById(id) {
  return User.findById(id).select('name email createdAt updatedAt');
}
