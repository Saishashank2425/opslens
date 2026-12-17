# REST API reference

Base URL in development: `http://127.0.0.1:3000/api`. On Vercel, the browser uses the same-origin relative `/api` path. Requests and responses use JSON except `204 No Content`. IDs are MongoDB ObjectIds.

## Response and error shape

Resource responses use `{ "data": ... }`. List incidents also include `pagination`. Errors are:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "name", "message": "..." }]
  }
}
```

Common statuses: `400` invalid input/lifecycle transition, `403` operational routes disabled in Vercel public-demo mode, `404` resource missing, `409` duplicate service name or service still referenced, `500` unexpected server failure. Unexpected details are not sent to clients.

Vercel public-demo mode blocks all dashboard, service, and incident routes. Health and demo-prefixed routes remain accessible. Local development retains the complete operational API.

## Health

| Method | Path | Behavior |
|---|---|---|
| GET | `/health` | `200 {status:"ok",database:"connected"}` or `503 {status:"unavailable",database:"disconnected"}`. |

## Services

`Service` has name, normalized unique slug, description, team, dependency references, and timestamps. Dependencies point from the service to services it consumes.

| Method | Path | Body/query | Success |
|---|---|---|---|
| GET | `/services` | — | `{data:[services...]}` with dependency names/slugs. |
| POST | `/services` | `{name, description?, team?, dependencies?: ObjectId[]}` | `201 {data:service}`. |
| GET | `/services/:id` | — | `{data:service}`. |
| PATCH | `/services/:id` | Any nonempty subset of name/description/team/dependencies | `200 {data:service}`. Slug is derived; self, missing, duplicate, or cycle-forming dependency edits are rejected. |
| DELETE | `/services/:id` | — | `204`; `409 SERVICE_IN_USE` if an incident or dependent service references it. |
| GET | `/services/:id/blast-radius` | — | `{data:{service,affectedServices:[{id,name,depth}]}}`, shortest BFS depth first. |

Names are 1–100 characters, descriptions at most 500, team at most 100. Service deletion and graph edits have documented check-then-write races if concurrent writes run.

## Incidents

Severity is `low|medium|high|critical`; lifecycle is `open|investigating|resolved`.

| Method | Path | Body/query | Success |
|---|---|---|---|
| GET | `/incidents` | `status`, `severity`, `serviceId`, `q`, `page`, `limit`, `from`, `to` | `{data:[...],pagination:{page,limit,total,totalPages}}`. Search is escaped, length-bounded, newest-first. Date filters apply to createdAt. |
| POST | `/incidents` | `{serviceId,title,description?,severity,fingerprint?}` | `201 {data:incident,isDuplicate:false}` or `200 {data:incident,isDuplicate:true}` for active repeat. |
| GET | `/incidents/:id` | — | `{data:incident}` with sorted activity. |
| GET | `/incidents/:id/timeline` | — | `{data:[activity events...]}` chronological. |
| POST | `/incidents/:id/assistant` | — | `{data:{source:"gemini"|"rule_based",analysis:{explanation,businessImpact,causeHypotheses,investigationSteps,recommendedActions}}}`. Analyzes incident and BFS impact context without modifying state. Rate limited to 6 requests per client IP per minute. |
| PATCH | `/incidents/:id` | Subset of `title`, `description`, `severity`, `status`, `rootCause`, `resolutionNotes` | `200 {data:incident}`. serviceId/fingerprint are immutable. |
| DELETE | `/incidents/:id` | — | `204`. |

Fingerprints are normalized and scoped by service. If omitted, SHA-256 of normalized title is used. A unique partial index covers only active statuses. A repeated active alert atomically increments occurrenceCount, updates lastSeenAt, and appends `alert.duplicate`; a recurrence after resolution creates a new incident. Resolution requires nonblank notes. Allowed transitions are open→investigating, open→resolved, and investigating→resolved. Reopening is unsupported.

The incident assistant uses `GEMINI_API_KEY`, optional `GEMINI_MODEL` (default `gemini-2.5-flash`), and optional `GEMINI_TIMEOUT_MS` (default `15000`, valid range `1000`–`30000`). The key is sent only in Google's `x-goog-api-key` request header, never in the URL or browser. Without a key, or if Gemini fails or returns invalid structured data, the API returns clearly labeled deterministic rule-based guidance. When configured, incident title/description, service name/description, severity/status/occurrence count, potential dependent-service names/depths, and a matching playbook are sent to Google's Gemini API. The model has no tools and cannot update incidents or execute recovery. The local rate limiter is process-memory only and does not replace authentication or durable protection.

## Dashboard

`GET /dashboard/summary?from=<ISO>&to=<ISO>` returns:

- `window`: normalized UTC boundaries and `[from,to)` semantics.
- `totals`: incidents created in the window, active/resolved counts for that cohort, incidents resolved in window, total alert occurrences, duplicates consolidated.
- `statusCounts` and `severityCounts` for incidents created in the window.
- `mttrHours`: mean `resolvedAt - firstSeenAt` for incidents resolved in the window; `null` when none qualify.

With no query parameters, the window is the last 30 days ending at request time. If only one bound is provided, the other is inferred as a 30-day window. UTC offsets in ISO strings are accepted and normalized. Occurrences count `incident.created` and `alert.duplicate` activity timestamps in the window.

## Interactive demo

The demo API uses the configured MongoDB database but only reads or mutates demo-scoped services and incidents (`isDemo: true`). Ordinary service and incident endpoints exclude those records; ordinary incident creation rejects demo services. Seeding checks reserved demo slugs and incident references before writing; conflicts return `409 DEMO_SLUG_CONFLICT` or `409 DEMO_INCIDENT_CONFLICT` and existing incidents are never reclassified. The demo routes have no authentication; Vercel exposes only these demo-scoped operations plus health, while local development binds to loopback. In public mode health adds publicDemo=true. POST /api/demo/initialize before other requests and retain the cookie. Use /api/demo/services, /api/demo/incidents and /api/demo/dashboard/summary with the contracts above. Missing sessions receive 401. Public reset returns ten sample services and four incidents. The empty reset response below applies locally. All infrastructure state changes are simulated.

| Method | Path | Body | Success |
|---|---|---|---|
| GET | `/demo` | — | `{data:{initialized,services,incidents}}`; services include `impactState` and shortest `impactDepth` (`1` for direct dependents, greater than `1` for indirect potential impact). |
| POST | `/demo/initialize` | — | `201 {data:{initialized,services,incidents}}`; creates or reuses the eight named e-commerce demo services. |
| POST | `/demo/failures` | `{scenario}` | `201 {data:{incident,isDuplicate,service,affectedServices}}`; each affected service includes its shortest BFS depth. Accepted scenarios are `database-connectivity`, `application-unavailable`, `high-cpu`, and `memory-exhaustion`. |
| POST | `/demo/incidents/:incidentId/duplicates` | — | `{data:{incident,isDuplicate:true}}`; only consolidates an active demo incident. |
| POST | `/demo/incidents/:incidentId/remediation` | — | `201 {data:action}`; selects and persists a matching rule-based playbook. Returns `422 NO_REMEDIATION_MATCH` when no playbook matches. |
| POST | `/demo/incidents/:incidentId/remediation/:actionId/decision` | `{decision:"approve"|"reject"}` | `{data:action}`; records a local demo decision, not an authenticated user approval. |
| POST | `/demo/incidents/:incidentId/remediation/:actionId/execute` | — | `{data:action}`; records a simulated execution only; no infrastructure is changed. |
| POST | `/demo/incidents/:incidentId/remediation/:actionId/verify` | `{result:"healthy"|"unhealthy"}` | `{data:incident}`; successful simulated verification marks the demo service healthy and resolves the incident with notes. Failed verification leaves it active and records escalation guidance. |
| POST | `/demo/reset` | — | `{data:{initialized:false,services:[],incidents:[]}}`; removes only demo records. Returns `409 DEMO_DATA_IN_USE` if a non-demo service or incident references demo services. |

Remediation state transitions are enforced by the API: `recommended → approved → executed → verified|verification_failed`, or `recommended → rejected`. Execution requires prior approval, and verification requires simulated execution. Reset and seed are not transactional with concurrent demo requests; do not use them as a multi-user shared environment.
