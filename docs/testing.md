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
- Seed tests verify demo service dependency edges are initialized only on insertion, so rerunning the seed does not overwrite dependency edits.
- Web smoke tests server-render the app shell and incident-page loading states; production build checks the full JSX/CSS bundle. Interactive browser-level form/error testing is not configured in this assessment build.
- `apps/api/tests/incident.integration.test.js` runs real MongoDB concurrency, partial-index, and recurrence checks only when deliberately enabled.

## Atlas integration test isolation

Set `RUN_DB_INTEGRATION=true` in local `.env` to opt in. Setup requires `MONGODB_TEST_URI` to name `opslens_test`, and `config/env.js` enforces the same rule in test mode. Tests create unique test services and fingerprints, then delete only records linked to their generated service IDs. They never clear the database or use `MONGODB_URI`.

The normal test run skips live DB tests so DNS/Atlas availability cannot block unrelated unit and UI checks. A skipped integration suite is not evidence that MongoDB behavior was verified. The initial local environment experienced Atlas SRV DNS `ECONNREFUSED`; the optional `DNS_SERVERS` override is available, but a successful live connection still needs to be established separately.

## Manual demo verification

1. Configure Atlas credentials locally; ensure the main URI selects `opslens` and the test URI selects `opslens_test`.
2. Run `npm run dev`, then check `http://127.0.0.1:3000/api/health`.
3. Run `npm run seed`; reload the UI and view the demo service graph, incident, and dashboard.
4. Create two services with a dependency, then use Impact to inspect BFS results.
5. Create an incident and submit the same fingerprint for the same service again; verify count/timeline increments. Resolve with notes, then submit it again and verify a new incident.
6. Review dashboard occurrence counts and first-seen MTTR.

Do not record manual verification as complete unless it actually occurred.
