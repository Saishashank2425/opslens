# Vercel Services deployment

## Project settings

| Setting | Value |
|---|---|
| Project name | `opslens` |
| Plan | Hobby |
| Repository | `Saishashank2425/opslens` |
| Root directory | Repository root |
| Production branch | `main` |
| Services | `api` (Express, `apps/api`) and `web` (Vite, `apps/web`) |
| Public routing | `/api/*` to `api`; all other paths to `web` |
| Service bindings | None; browser requests are same-origin `/api/...` |

`vercel.json` is the source of truth for service roots, entrypoints, workspace commands, and ordered rewrites. Vercel's service rewrite forwards the original request path: `/api/health` reaches Express as `/api/health`, so Express route prefixes stay unchanged. The web service rewrites client-side paths to `/index.html` for SPA refreshes.

Each service changes from its service root to the repository root, runs `npm ci` using the root `package-lock.json`, then builds its own npm workspace. These exact commands are stored in `vercel.json`. The local `npm run dev` scripts and Vite's localhost proxy remain unchanged.

## Environment variables

Set these in Vercel's server-side project environment settings. Never define a secret with a `VITE_` prefix.

| Variable | Required | Scope/value |
|---|---:|---|
| `MONGODB_URI` | Yes | Encrypted server-side URI whose path selects `opslens`. Set for Preview and Production; the application rejects any other runtime database name. |
| `PUBLIC_DEMO_MODE` | Yes | `true` for Preview and Production. Vercel also sets `VERCEL=1`, which independently activates the same fail-closed public-demo guard. |
| `GEMINI_API_KEY` | No | Optional encrypted server-side Gemini key. Omit it to use deterministic rule-based assistant responses. |
| `GEMINI_MODEL` | No | Optional model override; defaults to `gemini-2.5-flash`. |
| `GEMINI_TIMEOUT_MS` | No | Optional timeout; defaults to `15000` and accepts `1000`–`30000`. |

Do not configure `MONGODB_TEST_URI` or `RUN_DB_INTEGRATION` in Vercel. Test mode alone requires `MONGODB_TEST_URI` and enforces the isolated `opslens_test` database. The production serverless entrypoint loads runtime configuration on request, so Vercel's build phase does not require database secrets.

## Public data boundary

Vercel deployments disable operational dashboard, service, and incident routes. Health and demo-scoped routes remain available; the demo reads and mutates only records marked `isDemo: true`. Seed collision checks prevent an existing operational service with a reserved demo slug from being marked as demo. Reset deletes only demo-marked records and refuses when non-demo records reference them.

There is no authentication. Public sessions use a one-day HttpOnly cookie. Tabs share state, separate cookie jars have independent records. See [ADR 0010](decisions/0010-public-workspaces.md). This is not tenant isolation or a production-ready security model. Do not enable operational CRUD publicly without adding and reviewing an authentication/authorization boundary.

## Git deployment and external setup

Connect the repository to Vercel, keep `main` as the production branch, and enable automatic production deployments from pushes to `main`. Configure encrypted environment variables before the first production build/deployment. Configure secrets only in the Vercel dashboard. Verify that Atlas credentials previously exposed have been revoked, the app user has access only to the application database, and the network allowlist is as narrow as the deployment permits.

After deployment, verify `/`, a direct refresh of `/app?view=demo`, `/api/health`, demo initialization, service/incident simulation, blast-radius results, duplicate consolidation, resolution, and persistence. Operational CRUD should return `403 PUBLIC_DEMO_MODE` in Vercel.
