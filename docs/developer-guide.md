# Developer guide

## Repository layout

- `apps/api/src/app.js` composes Express middleware and routes; `server.js` connects to MongoDB and starts the listener.
- `apps/api/src/routes/` declares HTTP routes and validation middleware.
- `apps/api/src/controllers/` translates HTTP requests and responses.
- `apps/api/src/services/` contains incident, service graph, analytics, demo remediation, and incident assistant rules.
- `apps/api/src/config/incidentAssistant.js` reads optional Gemini settings without exposing secrets to the frontend.
- `apps/api/src/models/` defines the Mongoose `Service` and `Incident` schemas.
- `apps/api/src/validation/` contains request validators.
- `apps/web/src/api/` contains the browser's API client and endpoint functions.
- `apps/web/src/pages/` contains the dashboard, service, and incident screens; shared UI is in `components/`.
- `docs/decisions/` records the main architecture trade-offs.

## Request and data flow

The browser calls the functions in `apps/web/src/api/`, which use the shared fetch wrapper in `client.js`. Express registers JSON handling and routes in `app.js`; each route runs request validation before its controller. Controllers call domain services, which query Mongoose models. Errors are normalized by `middleware/errorHandler.js`; unknown paths use `middleware/notFound.js`. The incident assistant is read-only: `incidentAssistant.service.js` gathers incident/service/BFS/playbook context, while `incidentAssistantProvider.js` calls Gemini when configured and validates structured output. If Gemini is unavailable, the service returns explicitly labeled rule-based analysis.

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

## Extending incident assistant behavior

The Gemini request and its structured output validation are in `apps/api/src/services/incidentAssistantProvider.js`; factual context and the no-provider fallback are in `incidentAssistant.service.js`. Keep credentials on the API, use only existing incident and graph data, retain the explicit hypothesis disclaimer, and do not add model tools or action execution. The route and per-process request limiter are in `routes/incident.routes.js` and `middleware/rateLimit.js`. Provider and service tests live in `apps/api/tests/incidentAssistant*.test.js`.

## Frontend changes

Keep network handling in `apps/web/src/api/`, feature state and presentation in the relevant page, and genuinely shared presentation in `components/`. Reuse the existing loading, error, empty, and feedback patterns. The API remains authoritative for validation and state transitions.

## Demo seed and tests

`apps/api/src/services/demoSeed.js` contains seed behavior; `apps/api/scripts/seed.js` is its command-line entry point. The seed is designed not to overwrite operator-edited dependency edges on reruns. Run `npm test` for both workspaces. Live MongoDB tests are opt-in through `RUN_DB_INTEGRATION=true` and must use `MONGODB_TEST_URI` pointed at `opslens_test`.

## Features not implemented

There is no real cloud-integration module, authentication, or authorization. Remediation playbooks are predefined and demo execution is simulated. The optional incident assistant calls Gemini only when configured and does not take actions. Do not treat simulated remediation or assistant guidance as AWS operations or verified recovery.

## Common development issues

- **API exits before the health URL responds:** startup requires a successful MongoDB connection and index initialization. Check the local URI and Atlas network access without printing credentials.
- **Atlas SRV lookup fails:** `DNS_SERVERS` is an optional operator-selected override; leaving it unset uses the system resolver.
- **Integration tests skip:** set `RUN_DB_INTEGRATION=true` and confirm `MONGODB_TEST_URI` targets only `opslens_test`.
- **Vite cannot reach the API:** start the root `npm run dev` command and check that the API is listening at `127.0.0.1:3000`.

## Reproduce the public workspace locally

Set PUBLIC_DEMO_MODE=true for the API and restart it. Visit /app in two separate browser profiles. Follow WorkspaceEntry → connectWorkspace → health → POST /api/demo/initialize. Check the browser network panel for requests under /api/demo. Edit one profile, refresh, then reset. The second profile should keep its original records. Remove the flag and restart to restore local operational routes. See [ADR 0010](decisions/0010-public-workspaces.md) before adding any new data query.

## Interactive product page

ServiceScene.jsx loads the Three.js renderer only on the landing page. The scene is an illustrative five-service model, independent of the MongoDB demo. Simulate outage and Restore database change only the illustration. The SVG version remains available if WebGL cannot start. Motion pauses offscreen and respects reduced-motion preferences. The two editorial images in apps/web/public were generated for OpsLens. The site uses locally bundled Fraunces, DM Sans and IBM Plex Mono fonts.

Use /app?view=services to search the catalog, or /app?view=dashboard to explore the 24-hour, seven-day and 30-day metrics windows. The period applies to the aggregate metrics, while the service map represents current dependencies.
