# Development plan

## Delivery order

The approved plan divides implementation so each domain can be understood and verified separately. Work completed in this repository now includes all six planned phases; the table below records intended order and estimated effort, not a claim that the estimates were measured.

| Phase | Scope | Estimate |
|---|---|---:|
| 1. Foundation | npm workspaces, environment/Atlas configuration, Express/Vite bootstraps, health/errors, lint/test/build/dev, CI base | 2.5 h |
| 2. Services | Service CRUD, dependency validation/cycle prevention, delete conflicts, BFS impact endpoint | 2.5 h |
| 3. Incidents | Incident CRUD/search, active fingerprint deduplication, lifecycle, timeline, recurring alerts | 4 h |
| 4. Analytics | UTC windows, incident/occurrence totals, first-seen MTTR | 1.5 h |
| 5. UI | Dashboard, service and incident workflows, responsive states | 4.5 h |
| 6. Delivery | Tests, security review, seed, CI, ADRs and complete documentation | 3 h |

## Implemented phase outputs

1. **Foundation:** `apps/api` and `apps/web` workspaces, ignored secrets file, `.env.example`, Atlas database guard, optional DNS resolver setting, health route, shared middleware, CI/test scripts and app/server separation.
2. **Service domain:** Service model, layered REST endpoints, validation, normalized unique slug, directed dependency graph, cycle checks and BFS blast radius.
3. **Incident domain:** Incident model and active-only compound partial unique index, race-safe deduplication, recurrence after resolution, immutable identity, allowed lifecycle transitions, notes and timeline.
4. **Dashboard:** UTC `[from,to)` windows, alert occurrence event counts, status/severity groups, and MTTR from firstSeenAt to resolvedAt.
5. **Frontend:** React screens for the dashboard, service catalog/dependency editor/impact, incident filters/create/detail/update/delete and activity timeline.
6. **Delivery:** unit/HTTP/UI tests, opt-in Atlas integration tests, CI workflow, seed script, security controls, documentation and architecture decision records.

## Deliberately deferred

Authentication/RBAC, cloud alert ingestion, fuzzy matching, LLMs, microservices, elaborate charts, production deployment automation, high-volume event storage, and transaction-based graph serialization were excluded to keep the assessment small and independently understandable.
