# Architecture

![Public demo architecture](architecture.svg)

[View full-size diagram](architecture.svg) · [Deployment configuration](../vercel.json)

## How a repeated alert reaches the dashboard

```mermaid
sequenceDiagram
    actor Operator
    participant UI as React workspace
    participant API as Express API
    participant DB as MongoDB
    Operator->>UI: Open Demo
    UI->>API: GET /api/health
    API-->>UI: publicDemo = true
    UI->>API: POST /api/demo/initialize
    API->>DB: Seed missing examples for this workspace
    API-->>UI: Workspace and HttpOnly cookie on first visit
    Operator->>UI: Generate duplicate alert
    UI->>API: POST /api/demo/incidents/{id}/duplicates
    API->>DB: Match workspace, service, fingerprint and active status
    DB-->>API: Updated occurrence count and activity
    API-->>UI: Existing incident
    UI->>API: GET /api/demo
    API-->>UI: Refreshed incident timeline
    Operator->>UI: Open Overview
    UI->>API: GET /api/demo/dashboard/summary
    API->>DB: Aggregate this workspace and time range
    DB-->>API: Incident and alert counts
    API-->>UI: Updated response metrics
```

The browser sends the session cookie automatically. The API uses its digest to scope database queries. The duplicate update increments the counter and appends the timeline entry in one MongoDB operation. See [workspace middleware](../apps/api/src/middleware/workspace.js) and [incident service](../apps/api/src/services/incident.service.js).

## System shape

OpsLens is a JavaScript ES-module modular monolith with two npm workspaces:

- `apps/api`: Express HTTP API, Mongoose models, controllers, domain services, validation, and seed script.
- `apps/web`: React single-page UI built and served by Vite.

The root `package.json` provides shared developer commands and `package-lock.json` makes installs reproducible. The UI calls `/api`; Vite proxies it to the API while developing. No cross-workspace shared package or server-side rendering layer is needed.

## Product and interface boundary

The public landing page and the operational workspace are separate React page flows. The landing page uses a Three.js service scene with an SVG fallback and provides direct access to `/app?view=demo`; it does not replace the data-backed service and incident workflows. The `/signin` and `/register` routes explicitly state that accounts are not implemented rather than accepting credentials without authentication.

The interactive e-commerce environment uses the same service graph, incident deduplication, timeline, and persistence models as the operational application. Demo services and incidents carry `isDemo: true`; normal service/incident queries exclude them, and ordinary incident creation cannot target demo services. Demo endpoints query and mutate only demo-scoped records. The workspace response derives direct (`impactDepth: 1`) and indirect impact from the existing BFS traversal. This is data separation for a local assessment, not tenant isolation or authorization.

The operational dashboard renders a compact graph directly from registered service dependencies. Selecting a node calls the existing blast-radius endpoint; it does not fabricate edges or health. Native SVG and keyboard-operable nodes avoid adding a graph library for this small dataset. CSS path/state transitions provide restrained motion; GSAP/ScrollTrigger and React Flow were not added because no pinned scroll scene or graph interaction justified the extra dependencies.

Demo failure states and recovery playbooks are simulations. Recommendation, local operator decision, simulated execution, and verification outcomes are persisted on the incident and in its activity timeline. No cloud API, database repair, network operation, or external infrastructure action is called. Operational services default to `healthStatus: "unknown"` so the UI does not imply monitoring that is not integrated.

## Backend request flow

`apps/api/src/server.js` loads config, connects to Atlas, waits for registered Mongoose models' indexes, and then listens on loopback. `apps/api/src/app.js` assembles middleware/routes and exports the Express app for Supertest. Vercel uses `apps/api/src/serverless.js`, which lazily loads runtime configuration and connects before dispatching each request; the connector caches an in-flight connection and reuses the warm Mongoose connection, retrying after a failed attempt. This keeps local listener startup separate and does not require the test database in production. Controllers translate HTTP to service calls; services enforce business rules and coordinate persistence; models define fields, references, and indexes; `express-validator` is the single API validation library.

The final error middleware serializes errors as `{ "error": { "code": "...", "message": "...", "details": [] } }`. Unexpected errors have generic client messages and logs omit stack/message content that could contain sensitive data. Health returns `200` with database `connected`, or `503` with database `disconnected`.

## Optional incident assistant

`POST /api/incidents/:id/assistant` is a read-only service-layer workflow. `incidentAssistant.service.js` loads the existing incident, obtains downstream potential impact through `service.service.js`'s BFS result, and selects the existing rule-based playbook when applicable. It sends this bounded context to `incidentAssistantProvider.js` only when `GEMINI_API_KEY` is configured; Node's built-in `fetch` calls Gemini's JSON response API with a timeout and no tools. The response is parsed and strictly checked against the five expected fields and bounded text/list sizes. Missing configuration, provider errors, and malformed responses use a deterministic `rule_based` fallback; database lookup errors still propagate normally.

The UI discloses that incident context is sent to Google when Gemini is configured and labels the returned source. The assistant does not persist analysis, change incident status, confirm a root cause, or execute recommendations. A small in-memory per-IP limiter (6 requests/minute) is an assessment-scale abuse control only. Without Gemini credentials, the assistant remains functional using local data and predefined playbooks.

## Persistence

**Service** stores a unique normalized slug and references the services it depends on. To find impact, BFS reverses those links: from a failed service, visit services whose dependency list includes the current node. Graph edits check that referenced IDs exist, reject self/duplicate links, and detect a path back to the edited node. A visited set makes reads cycle-safe. Service deletion rejects existing dependent services and incidents.

`Service.healthStatus` is `unknown` by default for registered operational services. The demo seed initializes its own services as healthy; simulated failure and verification actions update these states only inside the demo workspace.
Demo seeding checks all reserved slugs and existing demo-service references before any write, only upserts records already marked `isDemo: true`, and fails with `409 DEMO_SLUG_CONFLICT` or `409 DEMO_INCIDENT_CONFLICT` for conflicting operational records. It never reclassifies existing incidents as demo data. This prevents a demo initialize/reset flow from claiming or deleting existing operational records.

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

Development API and Vite bind to `127.0.0.1`; API CORS allows the Vite loopback origin. Helmet supplies baseline headers. No authentication or authorization exists by design. Vercel deployments fail closed into public-demo mode (`VERCEL=1` or `PUBLIC_DEMO_MODE=true`), blocking operational dashboard/service/incident routes while preserving health and isolated demo operations. Public requests use [browser-scoped workspaces](decisions/0010-public-workspaces.md). The local simulator retains its shared seed. Keep Atlas allowlists/database roles narrow and never commit real environment files.

## Known concurrency and scale limitations

- Dependency cycle prevention and service deletion perform check-then-write operations; simultaneous graph edits or a concurrent incident insert can race. BFS avoids traversal loops but does not serialize writes. Transactions/graph serialization are deferred.
- Regex search is escaped and length-bounded but not a full-text search service.
- The model initializes indexes on connect; deployers still need to manage index changes deliberately in mature environments.
- The platform is an assessment/demo implementation, not a production-readiness claim.
