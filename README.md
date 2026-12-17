# OpsLens

[![Quality checks](https://github.com/Saishashank2425/opslens/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Saishashank2425/opslens/actions/workflows/ci.yml)

**Which customer-facing services could a database outage affect?** OpsLens maps service dependencies, groups repeat alerts into one incident and guides a team through simulated recovery. It records each decision so the team can review what happened and how long recovery took.

[Website](https://opslens-iota.vercel.app/) · [Live workspace](https://opslens-iota.vercel.app/app) · [Interactive demo](https://opslens-iota.vercel.app/app?view=demo) · [Architecture](docs/architecture.md) · [Code0 log](docs/code0-usage.md)

## Reviewer quick start

The public demo starts with ten services and four sample incidents. No account, credentials or installation required. Use fictional data only.

1. In **Overview**, select **PostgreSQL Database** to trace the services that depend on it. The graph shows potential impact.
2. Open **Demo** and choose **Jump to failure controls**. Keep the database scenario selected and click **Simulate failure**.
3. Select **Generate duplicate alert**. The same incident now has two occurrences.
4. Recommend remediation, approve the action, execute the simulated recovery and verify healthy status. Refresh to confirm the resolution persisted.
5. Return to Overview to review response metrics. **Reset demo** restores the samples for your browser session.

[Two-minute walkthrough](docs/review.md) · [Test coverage](docs/testing.md) · [Deployment guide](docs/deployment.md)

![OpsLens Overview with sample incident metrics and dependency graph](docs/overview.png)

<details>
<summary>Landing page and interactive 3D illustration</summary>

![OpsLens landing page with an illustrative service map](docs/landing.png)

The landing scene runs in the browser. The workspace uses the Express API and MongoDB to persist changes.

</details>

## Architecture

![React client, Vercel routing, Express service layer, MongoDB Atlas and optional Gemini assistant](docs/architecture.svg)

| Layer | Implementation |
| --- | --- |
| Browser | React, Vite and Three.js. The workspace uses same-origin JSON requests. |
| API | Node.js and Express. Validators check requests before controllers call domain services. |
| Storage | Mongoose models in MongoDB Atlas. A partial unique index prevents duplicate active incidents for a service and fingerprint. |
| Analysis | Breadth-first search traces downstream dependencies. MongoDB aggregation calculates incident volume, duplicates and mean time to resolution. |
| Assistant | Optional Gemini explanations with a rule-based fallback. Operator approval and recovery follow separate server-side rules. |

[Request flow and design decisions](docs/architecture.md) · [Public workspace isolation](docs/decisions/0010-public-workspaces.md) · [Full-size diagram](docs/architecture.svg)

## AI-assisted development

The [Code0 activity log](docs/code0-usage.md) records the objectives, suggestions, decisions, independent checks and outcomes for these five activities.

| Code0 activity | What was checked |
| --- | --- |
| Architecture review | Compared the proposed modules and delivery plan against the assessment and starting repository. |
| MERN workspace setup | Ran lint, tests and build, including health and error responses. |
| Atlas connectivity | Checked environment loading, DNS lookup failures and optional resolver configuration. |
| Product site and simulator | Reviewed service graph traversal and the persisted failure and recovery workflow. |
| Assistant security and deployment | Checked API key handling, database integration tests, connection reuse and Vercel routing. |

Later Codex work included browser session isolation, the 3D interface, release documentation and browser automation. The original Code0 log preserves the history of earlier design choices.

**Developer** — Anthadupula Sai Shashank, B.Tech CSE (AI and ML), JNTUH, Hyderabad. An independent project for the Frigga Cloud Software Developer Intern assessment.

## Local setup

Use Node.js 20.19+ or 22.12+ and npm. For the application, provide a MongoDB URI targeting `opslens`. Use a separate disposable `opslens_test` database for integration tests. If using Atlas, configure its network access list and a least-privilege database user.

From the repository root in PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
```

Edit `.env` locally and replace the placeholders in `MONGODB_URI` and `MONGODB_TEST_URI` with Atlas connection strings that select `opslens` and `opslens_test`, respectively. Keep the two databases separate. `.env` is ignored by Git; do not show its contents when troubleshooting.

Start both local applications:

```powershell
npm run dev
```

- Web UI: <http://127.0.0.1:5173>
- API: <http://127.0.0.1:3000>
- Health: <http://127.0.0.1:3000/api/health>

The API connects to Atlas and initializes schema indexes before listening; startup exits if that connection fails. After startup, the health endpoint returns 200 while MongoDB is connected and 503 if the connection is lost. Vite proxies `/api` requests to the local API.

If Node.js SRV lookup fails with `querySrv ECONNREFUSED` while Windows `nslookup` succeeds, optionally set `DNS_SERVERS` in `.env` to a comma-separated list of trusted resolver IP addresses, for example `DNS_SERVERS=<resolver-ip>`. Leave it blank/unset to use Node's system DNS. See [the architecture guide](docs/architecture.md#optional-dns-override).

## Product and interactive demo

The public product site explains the OpsLens incident workflow and links directly to the interactive e-commerce simulation. The operational dashboard includes a dependency graph built from registered services; selecting a node runs the existing blast-radius analysis. The simulation uses persisted, demo-scoped service and incident records to demonstrate failure impact, duplicate alert consolidation, rule-based recovery recommendations, simulated operator approval, and verification. Every infrastructure operation is simulated; no cloud credentials or external resources are used.

The assessment build has no authentication or role authorization. Sign-in and registration routes explain this limitation. On Vercel, the API automatically disables operational dashboard, service, and incident endpoints and exposes only the demo-scoped workflow and health check. Public reset replaces only the current browser workspace; this does not add authentication or make the application production-ready.

Incident details include an optional read-only assistant. Without a Gemini API key it provides labeled rule-based guidance; when Gemini is configured, incident details and dependency impact context are sent to Google's Gemini API. Set `GEMINI_API_KEY` locally to enable that provider, and review the disclosure before requesting analysis. The model cannot execute commands or change infrastructure; its cause suggestions are hypotheses.

## Vercel deployment

The repository is configured as one Vercel Services project with an Express API at `/api/*` and a Vite React SPA at `/`. The API uses the existing root npm workspaces and a reusable serverless MongoDB connection. Vercel's `VERCEL=1` environment automatically enables the public-demo boundary; set `PUBLIC_DEMO_MODE=true` explicitly for both Preview and Production as well. This disables operational data routes while leaving the health endpoint and `isDemo`-scoped interactive demo available.

Configure `MONGODB_URI` as a server-only Vercel environment variable selecting the `opslens` database. `GEMINI_API_KEY` is optional and server-only; never use a `VITE_` prefix. Do not configure `MONGODB_TEST_URI` or `RUN_DB_INTEGRATION` in Vercel. Exact service roots, commands, routing, environment scopes, and limitations are in [the Vercel deployment guide](docs/deployment.md). A live URL is intentionally omitted until account authentication, secrets, deployment, and public workflow verification are complete.

## Demo data

With the API environment configured and Atlas reachable, optionally initialize the demo service records from the command line:

```powershell
npm run seed
```

The seed script inserts or reuses only the named, demo-marked `OpsLens Demo` services; it does not clear collections or reclassify existing incidents. Reserved slug collisions or non-demo incidents linked to demo services abort initialization before any writes. Service fields and dependency edits are initialized only on insertion, and existing service state and incident status are preserved on reruns. In local operational mode the Initialize demo workspace action uses the same seed and does not create an active incident until a failure is simulated.

## Quality checks

```powershell
npm run lint
npm test
npm run build
```

Unit and HTTP validation tests run without a live MongoDB connection. The integration tests exercise real partial indexes and concurrent alert handling in the dedicated test database only. Opt in by setting `RUN_DB_INTEGRATION=true` in `.env` before `npm test`; test setup rejects a URI whose database name is not exactly `opslens_test`. The local simulator tests reset demo fixtures. Use a disposable test database.

GitHub Actions runs the integration suite against MongoDB 8 and follows the built app through Chromium. To reproduce the browser check, start a disposable MongoDB instance on `127.0.0.1:27017`, run `npx playwright install chromium` and then `npm run test:e2e` after the build. The browser fixture uses only the local `opslens_test` database.

## Product boundaries and known limitations

- Authentication, authorization, real cloud integrations, production alert ingestion, and multi-tenant isolation are intentionally out of scope.
- The optional Gemini assistant has no user authentication or authorization boundary, uses a per-process in-memory rate limit, and depends on an external provider when configured. It is not required for the core incident application and is not production-ready.
- Demo health states, alert events, recovery recommendations, approvals, and verification are simulated; registered operational services default to `unknown` because no live monitoring integration exists.
- Dependency-cycle checks and service deletion use check-then-write operations; simultaneous edits/deletes can race. The BFS traversal itself is guarded by a visited set.
- Activity events are embedded in incidents for atomic updates and straightforward timelines; very long histories may eventually require a separate collection.
- Regex search and graph traversal are designed for a small assessment dataset.
- Local development binds to loopback. Review CORS, authentication, rate limiting, deployment secrets, monitoring, and database access policies before any deployment.

## Documentation

- [Requirements and acceptance scope](docs/requirements.md)
- [Architecture and decisions](docs/architecture.md)
- [Implementation phases](docs/development-plan.md)
- [Coding standards](docs/coding-standards.md)
- [REST API reference](docs/api-reference.md)
- [Testing guide](docs/testing.md)
- [Developer guide](docs/developer-guide.md)
- [Interview guide](docs/interview-guide.md)
- [Developer learning notes](docs/learning-notes.md)
- [Progress and verification history](docs/progress.md)
- [Vercel Services deployment settings](docs/deployment.md)
- [Code0 usage activities](docs/code0-usage.md)
- [Architecture decision records](docs/decisions/)
