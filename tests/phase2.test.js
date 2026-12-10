import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createApp } from '../backend/control-plane/src/app.js';
import { createAuthService } from '../backend/control-plane/src/services/auth.service.js';
import { createProjectService } from '../backend/control-plane/src/services/project.service.js';
import { User } from '../backend/control-plane/src/models/user.model.js';
import { Project } from '../backend/control-plane/src/models/project.model.js';
import { ApiKey } from '../backend/control-plane/src/models/api-key.model.js';

process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-for-hmac-signing';
process.env.JWT_EXPIRES_IN = '1h';

const users = new Map();
const projects = new Map();
const keys = new Map();
let nextId = 1;
let graceToken;
const makeId = () => String(nextId++).padStart(24, '0');
const publicUser = ({ passwordHash, ...user }) => ({ ...user });

const userRepository = {
  async findUserByEmail(email) { return [...users.values()].find((user) => user.email === email) ?? null; },
  async createUser(data) {
    const user = { id: makeId(), ...data, createdAt: new Date() };
    users.set(user.id, user);
    return publicUser(user);
  },
  async findPublicUserById(id) {
    const user = users.get(id);
    return user ? publicUser(user) : null;
  }
};

const projectRepository = {
  async createProject(owner, data) {
    const project = { id: makeId(), owner, name: data.name, description: data.description ?? '', createdAt: new Date() };
    projects.set(project.id, project);
    return project;
  },
  async findProjectsByOwner(owner) { return [...projects.values()].filter((project) => project.owner === owner); },
  async findProjectByOwner(id, owner) { const project = projects.get(id); return project?.owner === owner ? project : null; },
  async updateProjectByOwner(id, owner, changes) {
    const project = await this.findProjectByOwner(id, owner);
    if (!project) return null;
    Object.assign(project, changes);
    return project;
  },
  async deleteProjectByOwner(id, owner) {
    const project = await this.findProjectByOwner(id, owner);
    if (project) projects.delete(id);
    return project;
  }
};

const apiKeyRepository = {
  async createApiKey(data) {
    const key = { id: makeId(), ...data, revokedAt: null, createdAt: new Date() };
    keys.set(key.id, key);
    return key;
  },
  async findApiKeysByProject(project, owner) {
    return [...keys.values()].filter((key) => key.project === project && key.owner === owner).map(({ keyHash, ...safeKey }) => safeKey);
  },
  async revokeApiKey(project, owner, id) {
    const key = keys.get(id);
    if (!key || key.project !== project || key.owner !== owner || key.revokedAt) return null;
    key.revokedAt = new Date();
    const { keyHash, ...safeKey } = key;
    return safeKey;
  },
  async deleteKeysForProject(project, owner) {
    for (const [id, key] of keys) if (key.project === project && key.owner === owner) keys.delete(id);
  }
};

const authService = createAuthService(userRepository);
const projectService = createProjectService(projectRepository, apiKeyRepository);
const server = createApp({ authService, projectService }).listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const baseUrl = `http://127.0.0.1:${server.address().port}`;
test.after(() => new Promise((resolve) => server.close(resolve)));

async function call(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`${baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { response, data: response.status === 204 ? null : await response.json() };
}

test('models define unique email, ownership, and API-key hash constraints', () => {
  assert.ok(User.schema.indexes().some(([fields, options]) => fields.email === 1 && options.unique));
  assert.equal(Project.schema.path('owner').isRequired, true);
  assert.equal(ApiKey.schema.path('keyHash').options.select, false);
  assert.ok(ApiKey.schema.indexes().some(([fields, options]) => fields.keyHash === 1 && options.unique));
});

test('registration, duplicate email, password login, user profile, and invalid token', async () => {
  const invalidRegistration = await call('/api/auth/register', {
    method: 'POST', body: { name: 'Ada', email: 'not-an-email', password: 'short' }
  });
  assert.equal(invalidRegistration.response.status, 400);

  const registration = await call('/api/auth/register', {
    method: 'POST', body: { name: 'Ada Developer', email: 'ADA@example.com', password: 'a-very-long-password' }
  });
  assert.equal(registration.response.status, 201);
  assert.equal(registration.data.user.email, 'ada@example.com');
  assert.ok(registration.data.token);
  assert.equal('passwordHash' in registration.data.user, false);
  const ada = [...users.values()].find((user) => user.email === 'ada@example.com');
  assert.notEqual(ada.passwordHash, 'a-very-long-password');

  const duplicate = await call('/api/auth/register', {
    method: 'POST', body: { name: 'Duplicate', email: 'ada@example.com', password: 'another-long-password' }
  });
  assert.equal(duplicate.response.status, 409);

  const login = await call('/api/auth/login', { method: 'POST', body: { email: 'ada@example.com', password: 'a-very-long-password' } });
  assert.equal(login.response.status, 200);
  const wrongPassword = await call('/api/auth/login', { method: 'POST', body: { email: 'ada@example.com', password: 'incorrect-password' } });
  assert.equal(wrongPassword.response.status, 401);
  const profile = await call('/api/auth/me', { token: registration.data.token });
  assert.equal(profile.response.status, 200);
  assert.equal(profile.data.user.email, 'ada@example.com');
  assert.equal((await call('/api/auth/me', { token: 'not.a.valid.token' })).response.status, 401);
  assert.equal((await call('/api/projects')).response.status, 401);
});

test('project CRUD is owner-scoped and blocks cross-user access attempts', async () => {
  const ada = [...users.values()].find((user) => user.email === 'ada@example.com');
  const graceRegistration = await call('/api/auth/register', {
    method: 'POST', body: { name: 'Grace Developer', email: 'grace@example.com', password: 'another-very-long-password' }
  });
  const adaLogin = await call('/api/auth/login', { method: 'POST', body: { email: 'ada@example.com', password: 'a-very-long-password' } });
  const adaToken = adaLogin.data.token;
  graceToken = graceRegistration.data.token;
  const created = await call('/api/projects', { method: 'POST', token: adaToken, body: { name: 'Payments API', description: 'Payment service' } });
  assert.equal(created.response.status, 201);
  const projectId = created.data.project.id;
  assert.equal((await call('/api/projects', { token: adaToken })).data.projects.length, 1);
  assert.equal((await call('/api/projects', { token: graceToken })).data.projects.length, 0);
  assert.equal((await call(`/api/projects/${projectId}`, { token: adaToken })).response.status, 200);
  const updated = await call(`/api/projects/${projectId}`, { method: 'PATCH', token: adaToken, body: { name: 'Billing API' } });
  assert.equal(updated.data.project.name, 'Billing API');
  assert.equal((await call(`/api/projects/${projectId}`, { token: graceToken })).response.status, 404);
  assert.equal((await call(`/api/projects/${projectId}`, { method: 'PATCH', token: graceToken, body: { name: 'Stolen' } })).response.status, 404);
  assert.equal((await call(`/api/projects/${projectId}`, { method: 'DELETE', token: graceToken })).response.status, 404);
  assert.equal((await call(`/api/projects/${projectId}`, { method: 'DELETE', token: adaToken })).response.status, 204);
});

test('project API keys are environment-scoped, hashed, one-time, and revocable', async () => {
  const adaLogin = await call('/api/auth/login', { method: 'POST', body: { email: 'ada@example.com', password: 'a-very-long-password' } });
  const token = adaLogin.data.token;
  const createdProject = await call('/api/projects', { method: 'POST', token, body: { name: 'Key Test Project' } });
  const projectId = createdProject.data.project.id;
  const created = await call(`/api/projects/${projectId}/keys`, {
    method: 'POST', token,
    body: { name: 'Production integration', environment: 'production', expiresAt: new Date(Date.now() + 60_000).toISOString() }
  });
  assert.equal(created.response.status, 201);
  assert.match(created.data.secret, /^fg_prod_/);
  const stored = keys.get(created.data.apiKey.id);
  assert.equal(stored.keyHash, createHash('sha256').update(created.data.secret).digest('hex'));
  assert.notEqual(stored.keyHash, created.data.secret);

  const listed = await call(`/api/projects/${projectId}/keys`, { token });
  assert.equal(listed.response.status, 200);
  assert.equal(JSON.stringify(listed.data).includes(created.data.secret), false);
  assert.equal(JSON.stringify(listed.data).includes('keyHash'), false);
  assert.equal((await call(`/api/projects/${projectId}/keys`, { token: graceToken })).response.status, 404);
  assert.equal((await call(`/api/projects/${projectId}/keys/${created.data.apiKey.id}`, { method: 'DELETE', token: graceToken })).response.status, 404);
  const revoked = await call(`/api/projects/${projectId}/keys/${created.data.apiKey.id}`, { method: 'DELETE', token });
  assert.equal(revoked.response.status, 200);
  assert.ok(revoked.data.key.revokedAt);
  assert.equal((await call(`/api/projects/${projectId}/keys/${created.data.apiKey.id}`, { method: 'DELETE', token })).response.status, 404);

  const development = await call(`/api/projects/${projectId}/keys`, { method: 'POST', token, body: { name: 'Local test key' } });
  assert.match(development.data.secret, /^fg_dev_/);
  const expired = await call(`/api/projects/${projectId}/keys`, {
    method: 'POST', token, body: { name: 'Old key', expiresAt: new Date(Date.now() - 60_000).toISOString() }
  });
  assert.equal(expired.response.status, 400);
});
