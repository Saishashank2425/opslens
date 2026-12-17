# Developer guide

## Repository layout

- `apps/api/src/app.js` composes Express middleware and routes; `server.js` connects to MongoDB and starts the listener.
- `apps/api/src/routes/` declares HTTP routes and validation middleware.
- `apps/api/src/controllers/` translates HTTP requests and responses.
- `apps/api/src/services/` contains incident, service graph, and analytics rules.
- `apps/api/src/models/` defines the Mongoose `Service` and `Incident` schemas.
- `apps/api/src/validation/` contains request validators.
- `apps/web/src/api/` contains the browser's API client and endpoint functions.
- `apps/web/src/pages/` contains the dashboard, service, and incident screens; shared UI is in `components/`.
- `docs/decisions/` records the main architecture trade-offs.

## Request and data flow

The browser calls the functions in `apps/web/src/api/`, which use the shared fetch wrapper in `client.js`. Express registers JSON handling and routes in `app.js`; each route runs request validation before its controller. Controllers call domain services, which query Mongoose models. Errors are normalized by `middleware/errorHandler.js`; unknown paths use `middleware/notFound.js`.

`Service.dependencies` stores references to other services. `Incident.serviceId` refers to its owning service and is immutable. Incidents also hold their immutable fingerprint, active-alert occurrence fields, resolution details, and embedded activity timeline. See `models/Service.js`, `models/Incident.js`, `services/incidentRules.js`, and `services/serviceGraph.js`.

## Adding an API endpoint

1. Add request rules to the relevant file in `apps/api/src/validation/`.
2. Declare the path and validation middleware in `apps/api/src/routes/`.
3. Add HTTP input/output handling to the relevant controller.
4. Put business rules and persistence calls in the corresponding service; keep Express request objects out of it.
5. Add focused service tests and route validation tests under `apps/api/tests/`; use the opt-in `opslens_test` database only for behavior that requires MongoDB.
6. Document the endpoint in `docs/api-reference.md` and run `npm run lint`, `npm test`, and `npm run build`.

## Adding graph behavior or metrics

Dependency validation and blast-radius traversal belong in `apps/api/src/services/serviceGraph.js` and `service.service.js`; analytics calculations belong in `dashboardMetrics.js` and MongoDB aggregation in `dashboard.service.js`. Keep traversal and metric rules unit-testable and preserve UTC `[from,to)` window semantics.

## Frontend changes

Keep network handling in `apps/web/src/api/`, feature state and presentation in the relevant page, and genuinely shared presentation in `components/`. Reuse the existing loading, error, empty, and feedback patterns. The API remains authoritative for validation and state transitions.

## Demo seed and tests

`apps/api/src/services/demoSeed.js` contains seed behavior; `apps/api/scripts/seed.js` is its command-line entry point. The seed is designed not to overwrite operator-edited dependency edges on reruns. Run `npm test` for both workspaces. Live MongoDB tests are opt-in through `RUN_DB_INTEGRATION=true` and must use `MONGODB_TEST_URI` pointed at `opslens_test`.

## Features not implemented

There is currently no remediation-playbook module or cloud-integration module. Do not treat simulated remediation, AWS operations, authentication, or authorization as existing behavior. If these are later approved, keep remediation rules separate from incident persistence and place any provider-specific integration behind an explicit isolated boundary; never grant real destructive permissions to the demo.

## Common development issues

- **API exits before the health URL responds:** startup requires a successful MongoDB connection and index initialization. Check the local URI and Atlas network access without printing credentials.
- **Atlas SRV lookup fails:** `DNS_SERVERS` is an optional operator-selected override; leaving it unset uses the system resolver.
- **Integration tests skip:** set `RUN_DB_INTEGRATION=true` and confirm `MONGODB_TEST_URI` targets only `opslens_test`.
- **Vite cannot reach the API:** start the root `npm run dev` command and check that the API is listening at `127.0.0.1:3000`.
