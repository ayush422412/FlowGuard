import { createHash, randomBytes } from 'node:crypto';
import { createAppError } from '@flowguard/shared';
import * as defaultProjectRepository from '../repositories/project.repository.js';
import * as defaultApiKeyRepository from '../repositories/api-key.repository.js';

export function createProjectService(projectRepository = defaultProjectRepository, apiKeyRepository = defaultApiKeyRepository) {
  function requireProject(project) {
    if (!project) throw createAppError('Project was not found', 404);
    return project;
  }

  async function createProject(owner, data) {
    return projectRepository.createProject(owner, data);
  }

  async function listProjects(owner) {
    return projectRepository.findProjectsByOwner(owner);
  }

  async function getProject(owner, id) {
    return requireProject(await projectRepository.findProjectByOwner(id, owner));
  }

  async function updateProject(owner, id, changes) {
    return requireProject(await projectRepository.updateProjectByOwner(id, owner, changes));
  }

  async function deleteProject(owner, id) {
    const project = requireProject(await projectRepository.findProjectByOwner(id, owner));
    await apiKeyRepository.deleteKeysForProject(project.id, owner);
    await projectRepository.deleteProjectByOwner(id, owner);
  }

  async function createProjectApiKey(owner, projectId, data) {
    await getProject(owner, projectId);
    if (data.expiresAt && new Date(data.expiresAt) <= new Date()) {
      throw createAppError('API key expiration must be in the future', 400);
    }
    const randomPart = randomBytes(32).toString('base64url');
    const environmentPrefix = data.environment === 'production' ? 'prod' : 'dev';
    const secret = `fg_${environmentPrefix}_${randomPart}`;
    const prefix = secret.slice(0, 14);
    const keyHash = createHash('sha256').update(secret).digest('hex');
    const apiKey = await apiKeyRepository.createApiKey({
      project: projectId,
      owner,
      name: data.name,
      environment: data.environment,
      prefix,
      keyHash,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : null
    });
    return { apiKey: toPublicApiKey(apiKey), secret };
  }

  async function listProjectApiKeys(owner, projectId) {
    await getProject(owner, projectId);
    return apiKeyRepository.findApiKeysByProject(projectId, owner);
  }

  async function revokeProjectApiKey(owner, projectId, keyId) {
    await getProject(owner, projectId);
    const apiKey = await apiKeyRepository.revokeApiKey(projectId, owner, keyId);
    if (!apiKey) throw createAppError('Active API key was not found', 404);
    return apiKey;
  }

  return { createProject, listProjects, getProject, updateProject, deleteProject, createProjectApiKey, listProjectApiKeys, revokeProjectApiKey };
}

function toPublicApiKey(apiKey) {
  return {
    id: apiKey.id,
    project: apiKey.project,
    name: apiKey.name,
    environment: apiKey.environment,
    prefix: apiKey.prefix,
    expiresAt: apiKey.expiresAt,
    revokedAt: apiKey.revokedAt,
    createdAt: apiKey.createdAt
  };
}

const defaultProjectService = createProjectService();
export const { createProject, listProjects, getProject, updateProject, deleteProject, createProjectApiKey, listProjectApiKeys, revokeProjectApiKey } = defaultProjectService;
