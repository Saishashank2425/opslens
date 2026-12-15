# REST API reference

Base URL in development: `http://127.0.0.1:3000/api`. Requests and responses use JSON except `204 No Content`. IDs are MongoDB ObjectIds.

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

Common statuses: `400` invalid input/lifecycle transition, `404` resource missing, `409` duplicate service name or service still referenced, `500` unexpected server failure. Unexpected details are not sent to clients.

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
| PATCH | `/incidents/:id` | Subset of `title`, `description`, `severity`, `status`, `rootCause`, `resolutionNotes` | `200 {data:incident}`. serviceId/fingerprint are immutable. |
| DELETE | `/incidents/:id` | — | `204`. |

Fingerprints are normalized and scoped by service. If omitted, SHA-256 of normalized title is used. A unique partial index covers only active statuses. A repeated active alert atomically increments occurrenceCount, updates lastSeenAt, and appends `alert.duplicate`; a recurrence after resolution creates a new incident. Resolution requires nonblank notes. Allowed transitions are open→investigating, open→resolved, and investigating→resolved. Reopening is unsupported.

## Dashboard

`GET /dashboard/summary?from=<ISO>&to=<ISO>` returns:

- `window`: normalized UTC boundaries and `[from,to)` semantics.
- `totals`: incidents created in the window, active/resolved counts for that cohort, incidents resolved in window, total alert occurrences, duplicates consolidated.
- `statusCounts` and `severityCounts` for incidents created in the window.
- `mttrHours`: mean `resolvedAt - firstSeenAt` for incidents resolved in the window; `null` when none qualify.

With no query parameters, the window is the last 30 days ending at request time. If only one bound is provided, the other is inferred as a 30-day window. UTC offsets in ISO strings are accepted and normalized. Occurrences count `incident.created` and `alert.duplicate` activity timestamps in the window.
