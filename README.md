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
│   ├── control-plane/         # Express management API
│   ├── api-gateway/           # Fastify gateway and health route
│   ├── workers/               # BullMQ worker process
│   ├── shared/                # Pino logger and shared error helpers
│   └── validation/            # Shared Zod environment schema
├── docs/PHASE_01_LEARNING.md  # File-by-file explanation
├── tests/                     # Node test runner checks
├── scripts/                   # Small runnable checks
├── docker-compose.yml         # MongoDB and Redis for local development
├── .env.example               # Safe local configuration template
├── .gitignore                 # Excludes local secrets and generated files
└── package.json               # npm workspaces and common commands
```

Each backend service has its own `src/` folders for `config`, `controllers`, `routes`, and `services` as applicable. The Control Plane also has `middlewares`, `models`, and `repositories`; the latter two are ready for domain data features and have no business schemas or queries in Phase 1. The gateway has its own controller and health route. Workers stay separate so background work does not share an HTTP application process.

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

Copy `.env.example` to `.env`. The server apps load it with dotenv and validate the values with Zod before startup. Invalid values fail with a clear message. Never commit `.env` or credentials.

```sh
npm test                      # Automated environment and health-route checks
npm run check:env             # Deliberately invalid config must fail clearly
npm run build                 # Dashboard production build
docker compose ps             # Check MongoDB and Redis container health
docker compose exec redis redis-cli ping
docker compose exec mongodb mongosh --quiet --eval "db.adminCommand('ping').ok"
```

Health routes are `GET http://localhost:3001/health` and `GET http://localhost:3000/health`. They return 503 when their required database service is unavailable. The API Gateway health check executes Redis `PING`; the Control Plane reports Mongoose's connection state.

Phase 1 does not implement authentication, request proxying, rate limiting, or analytics. See [the learning guide](docs/PHASE_01_LEARNING.md) for the role of each major file and function.
