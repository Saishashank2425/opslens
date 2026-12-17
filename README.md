# OpsLens

OpsLens is an independently selected MERN application for the Frigga Cloud Software Developer Intern assessment. Frigga Cloud requested a functional MERN application of the developer's choice; OpsLens is inspired by infrastructure incident-management products, not a Frigga-defined product specification.

The application manages service dependencies, consolidates repeated active alerts, tracks incident resolution, calculates service blast radius, and summarizes response metrics. It is a small modular monolith intended for assessment/demo use, not a production-ready incident platform.

## Reviewer Quick Start

[Open OpsLens](https://opslens-iota.vercel.app/app) · [Start the simulation](https://opslens-iota.vercel.app/app?view=demo) · [Demo script](docs/review.md)

Small teams need to see which customer journeys depend on a failing service. Select PostgreSQL Database in Overview, inspect affected services, then use Demo to practice recovery. A browser session starts with ten services and four incidents. No account or cloud credentials are required. Use fictional data.

![OpsLens interactive dependency map](docs/landing.png)

![OpsLens Overview with sample incident metrics and dependency graph](docs/overview.png)

Built independently by Anthadupula Sai Shashank, B.Tech CSE (AI and ML), JNTUH, Hyderabad. React and Vite call an Express API on Node.js. Mongoose persists records in MongoDB. See [architecture](docs/architecture.md) and [session isolation](docs/decisions/0010-public-workspaces.md).

### AI-assisted development

The [Code0 log](docs/code0-usage.md) records the original prompts, decisions and checks for five activities, including architecture review, workspace setup and Atlas configuration. The subsequent public routing and session work used Codex. No additional Code0 work is attributed to that change.

### Run locally

1. Install Node.js 20.19+ (or 22.12+) and run `npm ci`.
2. Copy `.env.example` to `.env`, configure separate Atlas URIs for `opslens` and `opslens_test`, then run `npm run dev`.
3. Open <http://127.0.0.1:5173> for the product site or <http://127.0.0.1:5173/app?view=demo> to launch the interactive simulation; check API readiness at <http://127.0.0.1:3000/api/health>.

The app requires a reachable MongoDB instance to start. The simulation initializes its own persisted demo services when launched; `npm run seed` is optional and creates those services without an active sample incident. See the [developer guide](docs/developer-guide.md) for request flow and extension points. The workspace screenshot uses local MongoDB fixtures in public mode.

## Requirements

- Node.js 20.19+ or 22.12+ and npm.
- MongoDB Atlas access, with separate databases `opslens` and `opslens_test`.
- Atlas network access configured for the developer's current IP and an appropriately scoped database user.

No local MongoDB server is needed. Never commit `.env` or paste credentials into source code, docs, screenshots, issue trackers, or commits.

## Setup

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

Unit and HTTP validation tests run without a live MongoDB connection. The integration tests exercise real partial indexes and concurrent alert handling in the dedicated test database only. Opt in by setting `RUN_DB_INTEGRATION=true` in `.env` before `npm test`; test setup rejects a URI whose database name is not exactly `opslens_test`. Integration tests create unique fixtures and remove only those fixtures.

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
- [Actual CodeZero usage activities](docs/code0-usage.md)
- [Architecture decision records](docs/decisions/)
