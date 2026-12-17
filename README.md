# OpsLens

OpsLens is an independently selected MERN application for the Frigga Cloud Software Developer Intern assessment. Frigga Cloud requested a functional MERN application of the developer's choice; OpsLens is inspired by infrastructure incident-management products, not a Frigga-defined product specification.

The application manages service dependencies, consolidates repeated active alerts, tracks incident resolution, calculates service blast radius, and summarizes response metrics. It is a small modular monolith intended for assessment/demo use, not a production-ready incident platform.

## Reviewer Quick Start

1. Install Node.js 20.19+ (or 22.12+) and run `npm ci`.
2. Copy `.env.example` to `.env`, configure separate Atlas URIs for `opslens` and `opslens_test`, then run `npm run dev`.
3. Open <http://127.0.0.1:5173> and check API readiness at <http://127.0.0.1:3000/api/health>.

The app requires a reachable MongoDB instance to start. For the demo data, run `npm run seed` after configuring the environment. See the [developer guide](docs/developer-guide.md) for request flow and extension points. No screenshot or demo recording has been captured in this repository yet; browser-level verification remains outstanding.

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

## Demo data

With the API environment configured and Atlas reachable, run:

```powershell
npm run seed
```

The seed script inserts only named `OpsLens Demo` services and an active sample incident; it does not clear collections. Service fields and dependency edits are only initialized on insertion, and existing incident status is preserved on reruns.

## Quality checks

```powershell
npm run lint
npm test
npm run build
```

Unit and HTTP validation tests run without a live MongoDB connection. The integration tests exercise real partial indexes and concurrent alert handling in the dedicated test database only. Opt in by setting `RUN_DB_INTEGRATION=true` in `.env` before `npm test`; test setup rejects a URI whose database name is not exactly `opslens_test`. Integration tests create unique fixtures and remove only those fixtures.

## Product boundaries and known limitations

- Authentication, authorization, real cloud integrations, production alert ingestion, and multi-tenant isolation are intentionally out of scope.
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
- [Actual CodeZero usage activities](docs/code0-usage.md)
- [Architecture decision records](docs/decisions/)
