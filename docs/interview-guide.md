# Interview guide

Use this guide to prepare to explain the code in your own words. Do not claim work or manual verification you did not perform.

## Product and boundaries

OpsLens is an independently selected MERN project inspired by infrastructure incident-management products. It manages service relationships, incidents, alert duplicates, blast radius, and response metrics. Authentication, real alert ingestion and cloud changes are out of scope.

## Architecture walkthrough

Start at `apps/api/src/app.js` and `server.js`: the app is composed separately from database connection and listener startup. A route validates input, a controller handles HTTP concerns, and a service implements business rules and persistence. On the frontend, `apps/web/src/pages/` calls endpoint helpers in `apps/web/src/api/`; the browser never connects directly to MongoDB.

## Core technical topics

- **Blast radius:** `apps/api/src/services/serviceGraph.js` uses a visited set and breadth-first traversal over reverse dependency edges to find dependent services, including shortest depth while avoiding cycles and duplicates. It represents potential impact, not confirmed service failure.
- **Deduplication:** `incidentRules.js` normalizes supplied fingerprints; `Incident.js` scopes uniqueness by service and applies the unique index only to active statuses. `incident.service.js` atomically increments occurrences and appends timeline activity; a resolved incident can recur as a new record.
- **Lifecycle:** incidents move from `open` to `investigating` or `resolved`, and from `investigating` to `resolved`. Resolution requires notes; resolved incidents cannot be reopened.
- **Analytics:** dashboard aggregation uses UTC half-open windows and measures MTTR from `firstSeenAt` to `resolvedAt`. No qualifying resolved incidents produces a null MTTR.
- **Trade-offs:** the modular monolith avoids distributed-system overhead; embedded activity enables simple incident timelines and atomic updates but may grow without bound; dependency edits and service deletion retain documented check-then-write race limitations.

## Verification and limitations to state clearly

Trace one example through the code before answering each question.

- **What happens on refresh?** In web/src/App.jsx, WorkspaceEntry uses state to hold mode and an effect to start connectWorkspace. The async function returns a Promise. Await yields control while fetch waits. The cleanup flag prevents an obsolete response from updating an unmounted component. WorkspaceApp passes props and callbacks to children. Updating refreshKey reruns data-loading effects.
- **Where does the browser get permission?** api/src/app.js keeps the operational guard. middleware/workspace.js hashes the random cookie and binds a filter to the async request. services/publicSeed.js uses insert-only writes so existing changes survive reloads. Explain why a cookie is a temporary bearer capability and why two tabs share edits.
- **What if two alerts arrive together?** Read deriveFingerprint in incidentRules.js, incrementActiveOccurrence in incident.service.js and the partial unique index in models/Incident.js. Explain normalized text, SHA-256, service IDs, atomic increments and duplicate-key retries. After resolution the partial index no longer covers that incident.
- **What can AI do?** In incidentAssistant.service.js, explainIncident reads incident and graph context, tries Gemini if configured and falls back to deterministic guidance. The assistant cannot execute a fix. remediation.service.js independently enforces recommendation, operator decision, simulated execution and verification.
- **Where are the boundaries?** serverless.js reuses the MongoDB connection promise. Describe why per-process rate limits do not coordinate across Vercel instances. Discuss distributed quotas, transactional reset, role-based access and moving long event histories out of embedded arrays.
- **What did you verify?** Open tests/publicWorkspace.integration.test.js. Explain the two cookie jars, scoped lookups, duplicate counter and reset assertions. Compare against the recorded Code0 decisions in code0-usage.md. Practice explaining a change you personally reviewed and one bug you can reproduce.

## Personal preparation

Before an interview, run the application if Atlas access is available, trace one route from browser call to database model, explain the deduplication index and a failure/race limitation, and answer questions without relying on this text as a script. Verify any personal-contribution statements against work you actually performed.
