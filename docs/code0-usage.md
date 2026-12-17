# Code0 usage log

This log records actual development activities, not planned or hypothetical work. Add entries only after the activity and independent verification have happened.

## Activity 1 — Architecture proposal and review

- **Prompt:** Review the OpsLens assessment requirements and propose acceptance criteria, project structure, schemas, API, implementation phases, decisions, risks, and a deadline-appropriate scope; do not implement code.
- **Recommendation:** Use a JavaScript modular monolith with separate API/UI workspaces, simple REST contracts, explicit service dependencies and BFS, and stage delivery into reviewable phases.
- **Independent verification:** Before foundation edits, inspected the local Git worktree and active branch; the repository contained only the CodeZero task metadata and no application files. The approved task tree identifies foundation as the first task. The task-start response confirmed that foundation is active.
- **Decision:** The architecture proposal was subsequently amended to use service-scoped active-only deduplication, explicit incident transitions, Atlas `opslens` / `opslens_test`, and one-phase-at-a-time review after human feedback.
- **Actual outcome:** The existing plan and task tree were retained and updated rather than duplicated. Phase 1 work began on the specified branch. No tests or implementation outcomes are claimed by this planning/review entry.

## Activity 2 — Foundation setup and verification

- **Prompt:** Start only Phase 1 from the approved plan, use MongoDB Atlas databases `opslens` and `opslens_test`, add the MERN workspace foundation and health/error handling, explain the setup, and stop for review.
- **Recommendation:** Keep Express app construction separate from server startup, use Vite's `/api` proxy, validate that runtime connection strings target the expected database, and keep local credentials in ignored `.env`.
- **Independent verification:** `git status --short` confirmed the intended branch and no pre-existing application files. `git check-ignore .env` confirmed `.env` is ignored. Ran `npm run lint`, `npm test`, and `npm run build` after implementation; test output reported 1 file and 2 tests passed, and the Vite production build succeeded. The first lint run found two JSX unused-variable errors; after adjusting the React entry point, lint passed.
- **Decision:** Used npm workspaces and ES modules; chose React 19/Vite, Express 5/Mongoose 8, `express-validator` as the sole backend validator, Vitest/Supertest for the initial API checks, and a health route that returns 503 when MongoDB is disconnected.
- **Actual outcome:** Dependencies installed and `package-lock.json` generated. The Atlas URI configuration enforces `opslens` for runtime and `opslens_test` for test mode. No `.env` with real Atlas credentials was created by this implementation. The initial `npm install` reported two critical dependency advisories; they were subsequently investigated and fixed as documented in Activity 5.

## Activity 3 — Root `.env` lookup debugging

- **Prompt:** Investigate why `npm run dev` reported missing `MONGODB_URI` although the ignored `.env` exists at the repository root; resolve it with a cross-platform root-relative path, do not reveal or duplicate credentials, run lint/tests, and record the debugging activity.
- **Recommendation:** Anchor dotenv's path to the API config module URL rather than `process.cwd()`, because npm runs a workspace script with `apps/api` as its working directory.
- **Independent verification:** Started the root `npm run dev` without opening or printing `.env`. The API no longer reported a missing variable and proceeded to an Atlas SRV DNS lookup; Vite responded with HTTP 200. The API health URL was unavailable because Atlas DNS lookup returned `ECONNREFUSED`. `npm run lint` passed and `npm test` passed with 1 file and 2 tests.
- **Decision:** Resolve the root `.env` using `fileURLToPath(new URL("../../../../.env", import.meta.url))`, which is independent of the current working directory and maps URLs to native Windows/POSIX paths.
- **Actual outcome:** The dotenv working-directory defect is fixed and its behavior was verified through workspace startup. Database connectivity remains unverified because the Atlas SRV lookup failed in this runtime; no credential values were read, logged, copied, or changed.

## Activity 4 — Optional Node.js DNS resolver override

- **Prompt:** Add optional `DNS_SERVERS` configuration for the reported Node.js Atlas SRV lookup failure, preserve system DNS when unset, avoid hardcoding Google DNS, update the example/documentation, and run lint/tests without exposing credentials.
- **Recommendation:** Parse a comma-separated environment value and apply it with Node's `dns.setServers()` immediately before `mongoose.connect()`, only when at least one server is supplied.
- **Independent verification:** `npm run lint` passed. `npm test` passed with 2 test files and 6 tests; the new tests verify list parsing, blank-variable behavior, that the configured resolver is applied before the Mongoose connection, and that an omitted resolver leaves `dns.setServers()` untouched.
- **Decision:** Keep resolver addresses operator-selected in local `.env`; `.env.example` contains only an empty `DNS_SERVERS=` setting and explains its optional format.
- **Actual outcome:** The override is wired into the normal API startup path and documented in the README and architecture guide. No live Atlas connection was attempted during this change, and no credentials were read or displayed.

## Activity 5 — Complete implementation, audit, and delivery review

- **Prompt:** Complete the approved OpsLens phases, add tests/docs/CI, investigate the two critical advisories, review the final code for security issues, then address reviewer findings without committing, pushing, or claiming unverified integration results.
- **Follow-up prompt:** After the core workflows were stable, integrate the preserved assessment and visual branches into `main`, run the quality gates, publish the verified application, and address genuine review findings without force-pushing.
- **Recommendation:** Keep the service/incident/analytics domains layered, use atomic operations and explicit lifecycle rules, make Atlas integration tests opt-in and test-database-only, upgrade the vulnerable MongoDB driver through a compatible patched Mongoose release, and avoid overwriting operator-edited demo dependencies on seed reruns.
- **Independent verification:** The initial implementation checks passed: lint; API 27 tests with 3 opt-in DB integration tests skipped; web 5 tests; and both workspace builds. In the later publication pass, lint and build passed again, and tests passed with API 28 and web 5 (3 opt-in DB tests skipped). The earlier `npm audit --json` reported zero vulnerabilities; it was not rerun during publication. The final secret-pattern scan matched only dummy `example.invalid` test fixtures, and `.env` had no tracked Git history. `git ls-remote` verified the published `main` reference. Atlas DNS had previously returned `ECONNREFUSED`; live database and browser verification remain outstanding.
- **Decision:** Upgrade to Mongoose 9.13.5 and require Node 20.19+ or 22.12+; avoid an unsafe transitive driver override. Keep `RUN_DB_INTEGRATION` opt-in. Initialize seed dependency edges with `$setOnInsert` only, and use existing server-render tests for initial page loading states rather than adding a DOM testing dependency.
- **Actual outcome:** Service registry/dependencies/BFS, incidents and active-only deduplication, lifecycle/timeline, dashboard metrics, responsive React workflows, seed, CI and assessment docs are implemented. A reviewer-found seed rerun overwrite and a resolved-incident notes invariant were fixed and regression-tested. README health-readiness wording now matches startup behavior. The merged visual branch supplied dependency updates but no completed redesign. Interactive browser behavior, live Atlas integration, and a visual review remain unverified; no remediation engine or actual demo recording is present.
