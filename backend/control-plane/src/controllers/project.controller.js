export function createProjectController(projectService) {
  return {
    async create(request, response) {
      response.status(201).json({ project: await projectService.createProject(request.user.id, request.body) });
    },
    async list(request, response) {
      response.json({ projects: await projectService.listProjects(request.user.id) });
    },
    async get(request, response) {
      response.json({ project: await projectService.getProject(request.user.id, request.params.id) });
    },
    async update(request, response) {
      response.json({ project: await projectService.updateProject(request.user.id, request.params.id, request.body) });
    },
    async remove(request, response) {
      await projectService.deleteProject(request.user.id, request.params.id);
      response.status(204).end();
    },
    async createKey(request, response) {
      response.status(201).json(await projectService.createProjectApiKey(request.user.id, request.params.id, request.body));
    },
    async listKeys(request, response) {
      response.json({ keys: await projectService.listProjectApiKeys(request.user.id, request.params.id) });
    },
    async revokeKey(request, response) {
      response.json({ key: await projectService.revokeProjectApiKey(request.user.id, request.params.id, request.params.keyId) });
    }
  };
}
