# Phase 2 learning guide: Authentication and projects

Phase 2 extends the existing Control Plane. It adds developer accounts, JWT login, ownership-scoped projects, and project API keys. The Gateway still only reports health; it does not proxy requests or validate these keys yet.

## Request flow

An incoming request passes through Express logging and JSON parsing, then a route. Small JavaScript functions check the body or route IDs. Protected routes run `auth.middleware.js`, which verifies the bearer token and attaches the user ID to the request. Controllers translate HTTP details into service calls. Services apply rules and use repositories. Repositories perform Mongoose queries. Errors flow to the error middleware and become safe JSON responses.

```text
HTTP request → simple input checks → JWT middleware → controller → service → repository → MongoDB
                                                               ↓
                                                      centralized errors
```

## Major files

- **`backend/shared/src/validation.js`** — Beginner-friendly checks for registration, login, project updates, API-key settings, and route IDs. Each function returns cleaned input or throws a clear 400 error.
- **`backend/control-plane/src/config/auth.js`** — `getAuthConfig()` checks that the JWT signing secret is present and at least 32 characters, and validates a simple token lifetime such as `1h`. The server calls it before accepting requests.
- **`models/user.model.js`** — Stores normalized unique email, display name, and bcrypt password hash. The password hash is excluded from normal Mongoose query results.
- **`models/project.model.js`** — Stores a required User reference as `owner`, name, description, and timestamps. The owner index supports developer-scoped queries.
- **`models/api-key.model.js`** — Stores project and owner references, key name, environment, a safe key prefix, SHA-256 hash, expiration, and revocation time. The hash is excluded from normal query results and unique indexed.
- **`repositories/user.repository.js`** — User lookups and inserts. Password hash is selected only for login; profile lookup selects public fields.
- **`repositories/project.repository.js`** — All project reads, updates, and deletes include both project ID and owner ID. This makes the ownership boundary part of the database query.
- **`repositories/api-key.repository.js`** — Creates keys, lists only safe metadata, revokes an active key by setting `revokedAt`, and removes a project’s keys when its project is deleted.
- **`services/auth.service.js`** — `createAuthService()` provides injectable repository behavior for tests. Registration hashes passwords with bcryptjs (12 salt rounds); login compares a submitted password against the stored hash; token creation and verification use HS256. The public user projection never includes `passwordHash`.
- **`services/project.service.js`** — `createProjectService()` checks project ownership and coordinates repositories. It creates project-specific API keys from 32 cryptographically random bytes. It returns the raw key only alongside the successful creation response and stores only its SHA-256 hash.
- **`middlewares/auth.middleware.js`** — Requires a `Bearer` token, verifies its signature and expiry, and sets `request.user`. Missing, invalid, or expired tokens get HTTP 401.
- **`middlewares/validate.middleware.js`** — Runs the plain JavaScript input checks before controller logic and forwards clear 400 errors for invalid bodies or route IDs.
- **`controllers/auth.controller.js` and `controllers/project.controller.js`** — Convert route calls to service calls and select HTTP statuses and response shapes. They do not contain persistence queries.
- **`routes/auth.routes.js` and `routes/project.routes.js`** — Connect the required URLs, validation, authentication, and controllers. The project router authenticates the whole route group.
- **`utils/async-handler.js`** — Forwards async controller rejections to Express’s centralized error handler.
- **`app.js`** — Assembles the Control Plane middleware and routes. It accepts service overrides so endpoint tests can use in-memory repositories without starting another database process.
- **`server.js`, `gateway.js`, and `worker.js`** — Start the three backend processes from the same `src/` folder.
- **`tests/phase2.test.js`** — Exercises actual HTTP routes, request checks, bcrypt password behavior, JWT login/profile, project CRUD, cross-user denial, and key generation/hash/revocation using in-memory repositories.

## Security concepts

### Password hashing

Passwords are never stored as readable text. bcrypt applies a per-password salt and an intentionally expensive calculation. The stored bcrypt string includes the salt and cost, so the same password does not produce the same stored value each time. At login, `bcrypt.compare()` checks the submitted password without recovering the original. Phase 2 uses 12 salt rounds and limits passwords to bcrypt’s 72-byte input limit.

### JWT authentication

After registration or successful login, FlowGuard signs a short-lived JWT with the server-only `JWT_SECRET`. The client sends it as `Authorization: Bearer <token>`. The middleware verifies the signature and expiration before attaching `sub` (the user ID) to `request.user`. A JWT is signed, not encrypted: clients can decode its claims, so it contains only the user ID and email. Use HTTPS in deployed environments and keep the signing secret out of source control.

### Project authorization

Authentication answers “who made the request?” Authorization answers “may this user act on this project?” Project repository methods query with both `_id` and `owner`. A project owned by another user is treated as not found (404), which avoids confirming the resource exists. API-key list and revoke queries also include both project and owner.

### API-key hashing and one-time display

An API key uses 32 bytes from Node’s cryptographic random generator, encoded into a readable environment prefix such as `fg_dev_` or `fg_prod_`. The complete secret is displayed only in the create response. FlowGuard stores a SHA-256 digest, which is compared efficiently when gateway key authentication is implemented in a later phase. The key hash is hidden by default in Mongoose, and list responses contain only safe metadata. Revocation is a timestamp, preserving an audit record; expired keys retain their metadata as well.

The logger redacts authorization and API-key headers. Request bodies and response bodies are not included in HTTP logs, so a newly issued key is not written to logs.

## API examples

Replace the example JWT and IDs with values from your responses. Keep an issued API key only in a secret manager; it is shown below as a shell variable for local testing.

```sh
BASE=http://localhost:3001

# Register. A successful response includes a user object and JWT.
curl -X POST "$BASE/api/auth/register" -H 'Content-Type: application/json' \
  -d '{"name":"Ada Developer","email":"ada@example.com","password":"a-long-password-123"}'

# Login, then copy the returned token into TOKEN.
curl -X POST "$BASE/api/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"ada@example.com","password":"a-long-password-123"}'
TOKEN='<jwt-from-login>'

# Read the authenticated profile.
curl "$BASE/api/auth/me" -H "Authorization: Bearer $TOKEN"

# Create and list projects.
curl -X POST "$BASE/api/projects" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Payments API","description":"Payment service"}'
curl "$BASE/api/projects" -H "Authorization: Bearer $TOKEN"
PROJECT_ID='<project-id>'

# Get, update, or delete one owned project.
curl "$BASE/api/projects/$PROJECT_ID" -H "Authorization: Bearer $TOKEN"
curl -X PATCH "$BASE/api/projects/$PROJECT_ID" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Billing API"}'

# Create a production key. Save the `secret` field now; it will not be shown again.
curl -X POST "$BASE/api/projects/$PROJECT_ID/keys" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"name":"Production app","environment":"production","expiresAt":"2030-01-01T00:00:00.000Z"}'

# List key metadata (never the complete key), then revoke a key by its ID.
curl "$BASE/api/projects/$PROJECT_ID/keys" -H "Authorization: Bearer $TOKEN"
KEY_ID='<key-id>'
curl -X DELETE "$BASE/api/projects/$PROJECT_ID/keys/$KEY_ID" -H "Authorization: Bearer $TOKEN"

# Delete the project after removing keys.
curl -X DELETE "$BASE/api/projects/$PROJECT_ID" -H "Authorization: Bearer $TOKEN"
```

## Commands

```sh
docker compose up -d
npm run dev:control-plane
npm test
```

The Phase 2 tests use in-memory repositories and do not need Docker. Run the Control Plane with MongoDB available to exercise the real repositories and persistence layer.
