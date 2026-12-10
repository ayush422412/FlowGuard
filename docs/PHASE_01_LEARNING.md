# Phase 1 learning guide

This guide explains why the foundation files exist, what they own, and how requests and startup flow through the system.

## Repository and shared packages

- **Root `package.json`** declares private npm workspaces under `frontend/` and `backend/*``, sets ES module mode and Node 22, and provides one-command scripts. npm links workspace packages locally so apps can import `@flowguard/shared` and `@flowguard/validation`.
- **`.env.example` / `.gitignore`** document local configuration and prevent `.env`, dependency folders, and generated output from being committed.
- **`docker-compose.yml`** runs MongoDB and Redis for development, with health checks and named volumes so local data survives container restarts.
- **`backend/validation/src/index.js`** defines the Zod environment schema. `parseEnvironment(values)` parses defaults and types, then throws one readable error listing bad variable names. Each server's config imports dotenv first, then calls this parser.
- **`backend/shared/src/logger.js`** exports `createLogger(serviceName, level)`, a Pino factory. Each app names its logger so structured records identify their source. Pretty output is enabled only outside production.
- **`backend/shared/src/errors.js`** exports `createAppError`, `notFoundHandler`, and `errorHandler`. The not-found middleware makes a 404; the final middleware logs and formats failures, and hides internal server error details from clients.
- **`backend/shared/src/index.js`** is the package's public export list, keeping consumers independent of internal file paths.

## Control Plane (Express + MongoDB)

- **`backend/control-plane/src/config/env.js`** loads `.env` and validates it once on process startup.
- **`config/logger.js`** creates the named Pino logger used by HTTP request logging and startup messages.
- **`config/database.js`** owns Mongoose connection lifecycle. `connectDatabase(uri)` sets a short server-selection timeout, logs connection errors, waits for a successful connection, and rejects on failure. `disconnectDatabase()` closes a live connection. `databaseStatus()` maps Mongoose's internal connection state to a small public status string.
- **`services/health.service.js`** assembles health data and reads database status; it has no Express request/response dependency.
- **`controllers/health.controller.js`** translates that data into an HTTP response, using 200 for a connected database and 503 otherwise.
- **`routes/health.routes.js`** maps `GET /health` to the controller.
- **`app.js`** constructs Express middleware in order: request logging, JSON parsing, routes, not-found handling, then centralized errors. `createApp()` is exported for clean composition and tests.
- **`server.js`** validates config (through the env import), connects to MongoDB before accepting traffic, starts the listener, then closes the HTTP server and database on SIGINT/SIGTERM. Startup failures are logged and terminate with a nonzero exit code.

The controller-service-repository pattern is applied where it helps. There is no repository yet because Phase 1 has no persisted domain entity or data operation; Mongoose connection setup belongs in configuration, not in an artificial empty repository.

## Gateway (Fastify + Redis)

- **`backend/api-gateway/src/config/env.js` and `config/logger.js`** provide validated settings and the gateway-specific structured logger.
- **`config/redis.js`** creates an ioredis client with lazy connection. `server.js` controls when the initial connection occurs; error events are logged in one place.
- **`routes/health.routes.js`** registers `GET /health`. It sends Redis `PING` and returns 200/`ok` or 503/`degraded` based on the actual result.
- **`app.js`** builds a Fastify instance and registers routes. Keeping creation separate from listening makes the route easy to exercise in tests.
- **`server.js`** connects Redis, starts the HTTP listener, and closes Fastify and Redis on shutdown signals. Failure to connect is visible and prevents a falsely healthy gateway from starting.

There is intentionally no proxying, traffic policy, or rate limiting in this phase.

## Workers (BullMQ)

- **`backend/workers/src/config/env.js`, `config/logger.js`, and `config/redis.js`** are the worker's independent validated settings, named logger, and BullMQ-compatible Redis connection.
- **`src/worker.js`** creates a BullMQ `Worker` for the foundation queue and attaches failed-job and connection error logs. The placeholder handler only acknowledges jobs; no product job is created or enqueued. On SIGINT/SIGTERM, `worker.close()` stops accepting work and waits for active work before Redis closes.

The worker runs separately from HTTP apps, so long tasks cannot block request handling.

## Dashboard (React + Vite)

- **`frontend/package.json`** declares React, React DOM, Redux Toolkit, React Redux, Vite, and the React plugin.
- **`index.html`** is Vite's browser entry document. **`vite.config.js`** enables JSX transformation.
- **`src/store/index.js`** creates the Redux Toolkit store. It is empty until a product feature needs state.
- **`src/main.jsx`** creates the React root, wraps the app in Redux `Provider`, and renders a small Phase 1 status screen.
- **`src/style.css`** holds the starter page styles.

## Verification files

- **`tests/foundation.test.js`** uses Node's built-in `node:test`; it checks environment defaults and invalid values, the control-plane health/not-found HTTP responses, and the gateway route with a fake successful Redis PING. These tests do not require Docker.
- **`scripts/check-env.js`** deliberately supplies an invalid port and succeeds only when validation fails with the expected clear prefix.
- **`README.md`** is the setup map: prerequisites, Compose startup, app commands, endpoint URLs, and service verification commands.

## Full startup and request flow

When an app starts, its environment module loads dotenv and Zod validates configuration. The control plane connects Mongoose before binding its port. The gateway connects Redis before binding. An HTTP health request enters the framework route, calls the health logic, checks the dependency state, and returns a small status object. On termination, each server stops accepting work before closing its database connection.
