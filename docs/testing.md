# Testing and verification

## Commands

From the repository root:

```powershell
npm run lint
npm test
npm run build
```

The root test script runs both workspace suites. CI runs the same three commands on Node 22.

## Coverage

- API route validation and shared error responses use Express + Supertest without a live Mongo connection.
- Service graph unit tests cover BFS shortest depth, diamond paths, corrupted cycles, and cycle prevention.
- Incident-rule tests cover fingerprints, allowed transitions, resolution notes, service-scoped active partial index shape, duplicate contention via a stateful model test double, and post-resolution recurrence.
- Dashboard tests cover defaults, UTC range handling, empty MTTR, occurrence totals, grouping, and the `resolvedAt - firstSeenAt` aggregation.
- Demo tests cover route validation, isolated seed structure, direct versus indirect BFS impact, incident scoping, rule-based playbook matching, approval-before-execution, and successful/failed simulated verification.
- Incident assistant unit tests cover optional Gemini configuration, strict structured response validation, incident/BFS/playbook context, provider failure fallback, route ID validation, and bounded per-process rate limiting. Provider tests use a mocked fetch; they do not prove live Gemini inference.
- Serverless connection tests verify concurrent requests share one pending Mongo connection and a failed connection can be retried. Public-demo guard tests verify Vercel blocks operational routes while leaving demo validation reachable. Vercel config tests cover API-before-SPA routing, preserved API prefixes, workspace build commands, and SPA fallback.
- Seed tests verify demo service dependency edges are initialized only on insertion, reserved slug collisions do not claim operational records, and rerunning the seed does not overwrite dependency edits.
- Web smoke tests server-render the app shell and incident-page loading states; production build checks the full JSX/CSS bundle. Interactive browser-level form/error testing is not configured in this assessment build.
- Service-topology rendering tests verify actual dependency edges, focusable button semantics, and the explicit unknown state when monitoring is not connected. Keyboard interaction has not been browser-tested.
- `apps/api/tests/incident.integration.test.js` runs real MongoDB concurrency, partial-index, and recurrence checks only when deliberately enabled.

## Atlas integration test isolation

Set `RUN_DB_INTEGRATION=true` in local `.env` to opt in. Setup requires `MONGODB_TEST_URI` to name `opslens_test`, and `config/env.js` enforces the same rule in test mode. Tests create unique test services and fingerprints, then delete only records linked to their generated service IDs. They never clear the database or use `MONGODB_URI`. The test harness fails before connecting if the URI is absent or points to any database other than `opslens_test`.

The normal test run skips live DB tests so DNS/Atlas availability cannot block unrelated unit and UI checks. To run them for one PowerShell session without changing `.env`, use `$env:RUN_DB_INTEGRATION='true'; $env:NODE_ENV='test'; npm test --workspace=apps/api`; the database-name guard remains mandatory. A skipped integration suite is not evidence that MongoDB behavior was verified. A live Gemini request is also distinct from the mocked provider tests and requires an operator-configured `GEMINI_API_KEY`.

## Manual demo verification

1. Configure Atlas credentials locally; ensure the main URI selects `opslens` and the test URI selects `opslens_test`.
2. Run `npm run dev`, then check `http://127.0.0.1:3000/api/health`.
3. Open `http://127.0.0.1:5173/app?view=demo` and initialize the demo workspace. Confirm the eight seeded services are marked simulated and start healthy.
4. Simulate a database or API failure; check the failed node, direct dependents, indirect potential impact, impact summary, and new incident timeline event.
5. Generate a duplicate alert and confirm one active incident's occurrence count and duplicate timeline event increase. Simulate another failure scenario to exercise separate incident history.
6. Request a recovery recommendation, reject it and confirm execution remains unavailable; reset the demo and initialize it again.
7. Repeat with approval, simulated execution, and a healthy verification. Confirm the incident resolves with notes and the demo service returns to healthy. Test failed verification separately and confirm the incident remains active.
8. Verify demo incidents do not appear in the operational incidents list or dashboard, and a standard incident creation request cannot target a demo service.
9. Create two operational services with a dependency, then use Impact to inspect BFS results. Create an incident and submit the same fingerprint twice; resolve it with notes and submit it again to verify recurrence.
10. Review dashboard occurrence counts and first-seen MTTR.

Do not record manual verification as complete unless it actually occurred. Browser screenshot review and interactive keyboard testing remain separate checks from the automated React render/build tests.

## Public release verification • 17 December 2026

For application commit 4143a87, lint and the production build passed. With RUN_DB_INTEGRATION=true and an isolated local MongoDB 8.0.12 database named opslens_test, 72 API and 12 web tests passed, zero failed or skipped. npm audit reported zero known vulnerabilities at the time of the check.

The new publicWorkspace.integration.test.js exercises two cookie jars, dependency edits and rejection of cycles, incident creation and deduplication, fallback guidance, resolution, metrics, reinitialization and reset. The local Chromium check measured document width on all four workspace tabs at 390px. The graph scrolls within its own panel.

A fresh Chromium session on opslens-iota.vercel.app loaded sample data, visited Services and Incidents, simulated a failure and duplicate, recommended, approved, executed and verified recovery, refreshed and reset that session. No operational calls were observed during the walkthrough. The cloud Chromium context required a certificate exception for the network proxy. Separate curl checks with normal certificate verification confirmed health, production assets and 403 responses for operational services, incidents and dashboard summary. No production collections were cleared.

Separate production HTTP checks used two new demo sessions and synthetic input. Service creation and dependency modification passed. A second session received 404 for the first session's service. Incident creation, an occurrence count of two, investigation, explanation, resolution, persistence and scoped reset passed. The assistant returned rule_based. No successful live Gemini response was observed.

## Repeatable Chromium check

The [Playwright test](../e2e/demo.spec.js) exercises the built UI through the serverless Express entry point. The [fixture](../e2e/server.js) requires loopback MongoDB on port 27017, database `opslens_test`, and public demo mode. It has no production URL option. GitHub Actions supplies an ephemeral MongoDB service. For a local run, start a disposable MongoDB instance on the same port and leave port 4188 free.

```sh
npm ci
npm run build
npx playwright install chromium
npm run test:e2e
```

The test checks the service search, incident list, alert consolidation, simulated approval and recovery, persisted resolution after refresh, mobile width, cancellation and confirmed reset. It fails on page exceptions, unsuccessful API calls and operational API requests. A local run with system Chromium passed alongside 72 API and 12 frontend tests with database integration enabled.
