# Architecture

## System shape

OpsLens is a JavaScript ES-module modular monolith with two npm workspaces:

- `apps/api`: Express HTTP API, Mongoose models, controllers, domain services, validation, and seed script.
- `apps/web`: React single-page UI built and served by Vite.

The root `package.json` provides shared developer commands and `package-lock.json` makes installs reproducible. The UI calls `/api`; Vite proxies it to the API while developing. No cross-workspace shared package or server-side rendering layer is needed.

## Backend request flow

`apps/api/src/server.js` loads config, connects to Atlas, waits for registered Mongoose models' indexes, and then listens on loopback. `apps/api/src/app.js` only assembles middleware/routes and exports the Express app for Supertest. Controllers translate HTTP to service calls; services enforce business rules and coordinate persistence; models define fields, references, and indexes; `express-validator` is the single API validation library.

The final error middleware serializes errors as `{ "error": { "code": "...", "message": "...", "details": [] } }`. Unexpected errors have generic client messages and logs omit stack/message content that could contain sensitive data. Health returns `200` with database `connected`, or `503` with database `disconnected`.

## Persistence

**Service** stores a unique normalized slug and references the services it depends on. To find impact, BFS reverses those links: from a failed service, visit services whose dependency list includes the current node. Graph edits check that referenced IDs exist, reject self/duplicate links, and detect a path back to the edited node. A visited set makes reads cycle-safe. Service deletion rejects existing dependent services and incidents.

**Incident** stores an immutable service ID and immutable normalized fingerprint; a compound unique partial index on `{serviceId, fingerprint}` includes only `open` and `investigating` records. This prevents duplicate active incidents for the same service while allowing the same signature on another service and a new incident after resolution. Occurrence count, last-seen timestamp, and duplicate timeline event update atomically in one MongoDB operation. A unique-index collision retries the active match; if resolution won, the request creates a fresh incident.

Activity is embedded in the incident. This keeps update and timeline event in one document write and avoids a transaction/collection for assessment-scale usage. Arrays have no explicit archival policy; extremely long incident histories may eventually approach MongoDB's document limit.

## Incident lifecycle

Only these transitions are accepted: `open → investigating`, `open → resolved`, `investigating → resolved`. Resolution requires nonblank notes and records `resolvedAt`. There is no reopening. PATCH allowlists mutable descriptive/severity/status/note fields; service and fingerprint identity cannot be changed.

## Dashboard definitions

Date range is `[from,to)` with UTC-normalized instants; defaults are the last 30 days ending at request time. Status/severity cohorts use `createdAt`; resolved MTTR cohort uses `resolvedAt` and the duration is `resolvedAt - firstSeenAt`. Occurrences are counted from creation and duplicate activity event timestamps. Empty MTTR is `null`.

## Environment, Atlas, and DNS

Copy `.env.example` to ignored `.env`. The API resolves the file relative to its config module URL, not `process.cwd()`, because npm workspace scripts run in the workspace directory. Runtime `MONGODB_URI` must name `opslens`; tests use only `MONGODB_TEST_URI` naming `opslens_test`.

If Node's SRV lookup fails against system DNS, optional `DNS_SERVERS` accepts comma-separated resolver IP addresses. The app calls Node `dns.setServers()` immediately before Mongoose connects and only when a nonempty value exists. Otherwise Node's system DNS configuration is left unchanged. Resolver choice remains operator-controlled; no resolver is hardcoded.

## Security boundary

Development API and Vite bind to `127.0.0.1`; API CORS allows the Vite loopback origin. Helmet supplies baseline headers. No authentication or authorization exists by design, so this must not be exposed as a public or production service. Keep Atlas allowlists/database roles narrow and never commit real environment files.

## Known concurrency and scale limitations

- Dependency cycle prevention and service deletion perform check-then-write operations; simultaneous graph edits or a concurrent incident insert can race. BFS avoids traversal loops but does not serialize writes. Transactions/graph serialization are deferred.
- Regex search is escaped and length-bounded but not a full-text search service.
- The model initializes indexes on connect; deployers still need to manage index changes deliberately in mature environments.
- The platform is an assessment/demo implementation, not a production-readiness claim.
