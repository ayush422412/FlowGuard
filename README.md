# FlowGuard

FlowGuard is an ES module monorepo for an Intelligent API Traffic Management Platform. Its top level is intentionally simple: `frontend/` holds the React app and `backend/` holds the server applications and shared backend code.

## Folder structure

```text
flowguard/
├── frontend/                 # React + Vite dashboard
│   └── src/
│       ├── api/               # HTTP client helpers
│       ├── components/        # Reusable UI components
│       ├── config/            # Frontend settings
│       ├── pages/             # Page-level components
│       ├── services/          # API-facing frontend operations
│       └── store/             # Redux Toolkit store
├── backend/
│   ├── control-plane/         # Independent Express management API package
│   │   └── src/               # config, controllers, middleware, models, routes, services
│   ├── api-gateway/           # Independent Fastify gateway package
│   │   └── src/               # config, controllers, routes, services
│   ├── workers/               # Independent BullMQ worker package
│   │   └── src/               # worker entry point and Redis config
│   └── shared/                # Common logger, environment, errors, and input checks
├── docs/PHASE_01_LEARNING.md  # File-by-file explanation
├── tests/                     # Node test runner checks
├── scripts/                   # Small runnable checks
├── docker-compose.yml         # MongoDB and Redis for local development
├── .env.example               # Safe local configuration template
├── .gitignore                 # Excludes local secrets and generated files
└── package.json               # npm workspaces and common commands
```

All backend code stays under the single `backend/` folder. The Control Plane, Gateway, and worker each have their own package, dependencies, and startup command, so they can be run and deployed independently. They share only common helpers from `backend/shared/`. Request checks use small plain JavaScript functions; this project does not use Zod.

## Requirements and first run

- Node.js 22 LTS and npm 10+
- Docker Desktop with Compose

```sh
cp .env.example .env
docker compose up -d
npm install
```

Start each process in a separate terminal:

```sh
npm run dev:control-plane
npm run dev:gateway
npm run dev:workers
npm run dev:dashboard
```

The control plane listens on `http://localhost:3001`, the gateway on `http://localhost:3000`, and Vite prints the dashboard URL. Stop apps with Ctrl+C. Stop infrastructure with `docker compose down`; named volumes preserve local database data.

## Configuration and verification

Copy `.env.example` to `.env`, then replace `JWT_SECRET` with a private random secret of at least 32 characters. The backend loads settings with dotenv and checks them using simple JavaScript functions before startup. Invalid values fail with a clear message. Never commit `.env` or credentials.

```sh
npm test                      # Foundation and Phase 2 API checks
npm run check:env             # Deliberately invalid config must fail clearly
npm run build                 # Dashboard production build
docker compose ps             # Check MongoDB and Redis container health
docker compose exec redis redis-cli ping
docker compose exec mongodb mongosh --quiet --eval "db.adminCommand('ping').ok"
```

Health routes are `GET http://localhost:3001/health` and `GET http://localhost:3000/health`. They return 503 when their required database service is unavailable. The API Gateway health check executes Redis `PING`; the Control Plane reports Mongoose's connection state.

Phase 2 adds developer registration/login, JWT-protected profile and project endpoints, project-specific development and production keys, and ownership enforcement. API-key validation in the Gateway, request proxying, rate limiting, and analytics are not implemented. See the [Phase 1 learning guide](docs/PHASE_01_LEARNING.md) and [Phase 2 learning guide with API examples](docs/PHASE_02_LEARNING.md).
