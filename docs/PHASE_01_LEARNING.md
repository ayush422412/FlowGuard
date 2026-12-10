# Phase 1 learning guide: Project foundation

The project keeps a simple top level: `frontend/` and one `backend/` folder. Inside the backend, the Control Plane, Gateway, and Workers are separate npm packages. They can run independently, while common setup and logging live in `backend/shared/`.

## Root files and folders

- **Root `package.json`** lists the frontend and backend service workspaces and provides short commands to run each process.
- **`backend/control-plane/package.json`** lists Express, Mongoose, and authentication dependencies for the management API.
- **`backend/api-gateway/package.json`** lists Fastify and Redis dependencies for the API gateway.
- **`backend/workers/package.json`** lists BullMQ and Redis dependencies for background jobs.
- **`backend/shared/`** contains code used by multiple backend services, such as the logger and environment loader.
- **`.env.example`** lists local settings. Copy it to `.env` and replace the development JWT secret before production.
- **`.gitignore`** keeps `.env`, dependencies, build output, and logs out of source control.
- **`docker-compose.yml`** starts MongoDB and Redis for local development, with health checks and persistent named volumes.
- **`scripts/check-env.js`** deliberately tries an invalid port to show the environment error handling.
- **`tests/`** contains built-in Node tests for configuration and the HTTP routes.

## Shared backend code

- **`backend/shared/src/env.js`** loads dotenv and checks environment values with straightforward JavaScript. `parseEnvironment(values)` returns ports and URLs, or throws a clear error.
- **`backend/shared/src/logger.js`** builds Pino loggers and redacts authorization and API-key headers.
- **`backend/shared/src/errors.js`** creates application errors and formats safe HTTP error responses.
- **`backend/shared/src/validation.js`** contains beginner-readable request checks for authentication, projects, API keys, and route IDs.
- **`backend/shared/src/index.js`** exports these helpers for the service packages.

## Control Plane (`backend/control-plane/`)

- **`src/config/`** contains the JWT settings, MongoDB connection, and the Control Plane logger.
- **`src/controllers/`** handles authentication, projects, and the health endpoint. Controllers translate HTTP requests into service calls.
- **`src/middlewares/`** contains JWT authentication, input checks, and centralized error handling.
- **`src/models/`** defines Mongoose `User`, `Project`, and `ApiKey` collections.
- **`src/repositories/`** contains database queries. Project and key queries include the owner's ID.
- **`src/routes/`** maps URLs to middleware and controllers.
- **`src/services/`** contains authentication, project, and health logic without HTTP details.
- **`src/app.js`** assembles the Express app. **`src/server.js`** checks settings, connects MongoDB, listens for requests, and shuts down cleanly.

## API Gateway (`backend/api-gateway/`)

- **`src/config/`** holds gateway Redis, environment, and logger setup.
- **`src/controllers/`, `src/routes/`, and `src/services/`** handle the Fastify health check and Redis ping.
- **`src/app.js`** builds the Fastify app. **`src/server.js`** connects Redis, starts listening, and closes cleanly on shutdown.

The Gateway is independent of the Control Plane and currently only exposes health. It does not yet proxy requests or validate project keys.

## Workers (`backend/workers/`)

- **`src/config/`** contains the shared environment settings, worker logger, and BullMQ-compatible Redis connection.
- **`src/worker.js`** starts a BullMQ worker and closes it and Redis cleanly on shutdown.

## Request and startup flow

Each package has its own entry point and runtime dependencies. Start only the service you need. A Control Plane request passes through logging, JSON parsing, input checks, optional JWT authentication, a controller, a service, and a repository. Errors are formatted by shared middleware. The Gateway and worker share common config helpers but run as independent processes.
