export function createAuthController(authService) {
  return {
    async register(request, response) {
      response.status(201).json(await authService.registerDeveloper(request.body));
    },
    async login(request, response) {
      response.json(await authService.loginDeveloper(request.body));
    },
    async getMe(request, response) {
      response.json({ user: await authService.getDeveloperProfile(request.user.id) });
    }
  };
}
