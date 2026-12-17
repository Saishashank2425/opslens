# Development progress

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 1. Foundation | Complete | npm workspaces, Atlas env guards, root dotenv path, optional DNS resolver, health/error middleware, startup scripts. |
| 2. Services | Complete | Service CRUD, dependency validation/cycle prevention, delete conflicts, BFS blast radius. |
| 3. Incidents | Complete | Active-only service-scoped partial index, race-safe deduplication, lifecycle, notes, timeline, CRUD/search. |
| 4. Analytics | Complete | UTC `[from,to)` windows, status/severity groups, occurrence totals, first-seen MTTR. |
| 5. Frontend and product site | Implemented; visual inspection outstanding | Responsive marketing storytelling, original interactive SVG scenes, operational dependency graph, no-auth notices, and backend-backed simulated e-commerce demo. |
| 6. Optional incident assistant | Implemented; live provider/browser verification outstanding | Read-only Gemini analysis with structured validation, rule-based fallback, API rate limit, incident-detail UI, and documentation. |
| 7. Delivery | Configuration prepared; external deployment pending | Vercel Services config and local production boundaries are implemented. Account authentication, encrypted environment variables, live deployment, and browser verification remain outstanding. |

## Latest automated verification

- `$env:RUN_DB_INTEGRATION='true'; $env:NODE_ENV='test'; npm test --workspace=apps/api`: 71 passed, 0 skipped. The three incident integration cases and the demo workflow integration ran against the isolated `opslens_test` database.
- `npm test --workspace=apps/web`: 8 passed.
- `npm run lint`: passed.
- `npm run build`: passed API syntax checks and Vite production build.
- Assistant tests mock Gemini and verify context mapping, strict output validation, fallback behavior, timeout abort, route validation, request limiting, and that the API key is sent only in the authentication header. No live Gemini inference is claimed.
- New API tests verify Vercel connection reuse/retry, fail-closed operational route protection, reserved demo slug collision handling, production config without test DB credentials, and routing configuration.
- Live demo integration ran initialize → failure → duplicate consolidation → simulated remediation/verification → incident resolution → persistence → reset, entirely in `opslens_test`.
- New web smoke coverage verifies the product site, demo entry point, and operational dependency graph render. Tests do not exercise a live browser session.
- `git diff --check` passed. The Vercel service-root workspace build commands were verified locally; Vercel CLI is not installed.

## External verification outstanding

- Live MongoDB tests now pass against `opslens_test`; no destructive test used the `opslens` runtime database.
- The reference page was inspected through its fetched content; it presents cold-chain monitoring. No reference screenshots were available in the session. No browser screenshot or responsive keyboard inspection was available. The responsive CSS, reduced-motion styles, accessible SVG descriptions, and modal focus/escape behavior are implemented, but not visually verified at the requested viewport sizes.
- Interactive frontend loading/error workflows, the assistant UI, and demo workflow have not been verified in a real browser in this task.
- Live Gemini inference remains unverified. The application expects `GEMINI_API_KEY`; an earlier security review reported an unused `AI_API_KEY` variable in ignored local `.env`. Its value was not read or copied. Configure `GEMINI_API_KEY` privately to test live provider mode; if the unused value is real, rotate it.
- The Gemini key-in-URL finding was fixed by sending it in `x-goog-api-key` and covered by a regression test. The second review found legacy incident reclassification during demo seeding; initialization now rejects conflicts and never reclassifies incidents. The follow-up review confirmed the fix and found no remaining or new source/test vulnerabilities.
- Root `vercel.json`, serverless Express entry, reusable MongoDB connection, public-demo safeguards, same-origin API routing, SPA fallback, and deployment documentation are present. No public deployment has been tested or claimed: Vercel CLI is absent, and account authentication/environment secrets must be configured.
- README screenshots and a demo recording have not been captured; none are claimed.
- Authentication, real cloud integrations, production deployment, and real infrastructure remediation remain intentionally out of scope.
