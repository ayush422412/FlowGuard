import { ApiKey } from '../models/api-key.model.js';

export function createApiKey(data) {
  return ApiKey.create(data);
}

export function findApiKeysByProject(project, owner) {
  return ApiKey.find({ project, owner }).select('-keyHash').sort({ createdAt: -1 });
}

export function revokeApiKey(project, owner, keyId) {
  return ApiKey.findOneAndUpdate(
    { _id: keyId, project, owner, revokedAt: null },
    { revokedAt: new Date() },
    { new: true }
  ).select('-keyHash');
}

export function deleteKeysForProject(project, owner) {
  return ApiKey.deleteMany({ project, owner });
}
