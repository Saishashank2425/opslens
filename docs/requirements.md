# Requirements and acceptance scope

## Assessment context

Frigga Cloud requested a functional MERN application of the developer's choice. OpsLens is independently selected and inspired by infrastructure incident-management products; it is not a Frigga-prescribed product.

## Functional requirements

- Register, list, update, and delete services, with service names, team/description, and directed dependency edges.
- Reject invalid/self dependencies and cycle-forming dependency edits. Do not delete services referenced by another service or incident.
- Create, list, search, filter, inspect, update, and delete incidents, with severity (`low`, `medium`, `high`, `critical`) and lifecycle (`open`, `investigating`, `resolved`).
- Resolve only on transitions open→investigating, open→resolved, and investigating→resolved. Require nonblank resolution notes; resolved incidents cannot reopen. Keep incident service and fingerprint immutable.
- Deduplicate by normalized fingerprint within a service and only among active incidents. Repeated alerts atomically increment occurrence count, update last seen, and append an activity event. A recurrence after resolution opens a new incident.
- Analyze transitive dependents by BFS and report shortest dependency depth.
- Show an incident's chronological activity timeline and root-cause/resolution notes.
- Dashboard totals include active/resolved incidents, severity/status counts, alert occurrences, duplicates consolidated, and MTTR from firstSeenAt to resolvedAt.

## Analytics definitions

Dashboard date windows are UTC instants with inclusive `from` and exclusive `to`: `[from, to)`. Defaults cover the last 30 days ending at request time. Status/severity incident counts use incidents created in the window. MTTR includes incidents resolved in the window and is the arithmetic mean of `resolvedAt - firstSeenAt`; return `null` when no resolved incidents qualify. Occurrence totals count the initial alert and each duplicate activity event whose timestamp falls in the window.

## Nonfunctional and technical requirements

- JavaScript ES modules, npm workspaces, MongoDB Atlas with Mongoose, Express, React/Vite, Node.
- Layered API routes/controllers/services/models/validation and centralized JSON errors.
- Keep secrets in ignored `.env`; `.env.example` contains placeholders only. Development database is `opslens`; test database is `opslens_test`.
- Validate browser and API inputs, cap search and pagination, and use deterministic sorting.
- Unit/API/UI tests, ESLint, production builds, GitHub Actions, repeatable non-destructive demo seed, and clear documentation.
- Modular monolith and local assessment/demo boundary; no authentication, real cloud integrations, microservices, LLM integrations, or claims of production readiness.

## Completion criteria

Core API and React workflows build; `npm run lint`, `npm test`, and `npm run build` pass; CI runs those commands; test integration uses only `opslens_test`; docs describe routes, semantics, trade-offs, setup, testing, and known limitations; demo data does not clear unrelated collections.
