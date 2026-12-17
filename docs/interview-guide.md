# Interview guide

Use this guide to prepare to explain the code in your own words. Do not claim work or manual verification you did not perform.

## Product and boundaries

OpsLens is an independently selected MERN project inspired by infrastructure incident-management products. It manages service relationships, incidents, alert duplicates, blast radius, and response metrics. Authentication, real alert ingestion, cloud changes, and production deployment are out of scope.

## Architecture walkthrough

Start at `apps/api/src/app.js` and `server.js`: the app is composed separately from database connection and listener startup. A route validates input, a controller handles HTTP concerns, and a service implements business rules and persistence. On the frontend, `apps/web/src/pages/` calls endpoint helpers in `apps/web/src/api/`; the browser never connects directly to MongoDB.

## Core technical topics

- **Blast radius:** `apps/api/src/services/serviceGraph.js` uses a visited set and breadth-first traversal over reverse dependency edges to find dependent services, including shortest depth while avoiding cycles and duplicates. It represents potential impact, not confirmed service failure.
- **Deduplication:** `incidentRules.js` normalizes supplied fingerprints; `Incident.js` scopes uniqueness by service and applies the unique index only to active statuses. `incident.service.js` atomically increments occurrences and appends timeline activity; a resolved incident can recur as a new record.
- **Lifecycle:** incidents move from `open` to `investigating` or `resolved`, and from `investigating` to `resolved`. Resolution requires notes; resolved incidents cannot be reopened.
- **Analytics:** dashboard aggregation uses UTC half-open windows and measures MTTR from `firstSeenAt` to `resolvedAt`. No qualifying resolved incidents produces a null MTTR.
- **Trade-offs:** the modular monolith avoids distributed-system overhead; embedded activity enables simple incident timelines and atomic updates but may grow without bound; dependency edits and service deletion retain documented check-then-write race limitations.

## Verification and limitations to state clearly

The current automated checks are `npm run lint`, `npm test`, and `npm run build`. The last run passed lint and build; API tests reported 28 passed and 3 opt-in database tests skipped, while web tests reported 5 passed. Live Atlas and browser-level demo verification remain outstanding. There is no remediation engine, authentication, or real cloud integration in the current application.

## Personal preparation

Before an interview, run the application if Atlas access is available, trace one route from browser call to database model, explain the deduplication index and a failure/race limitation, and answer questions without relying on this text as a script. Verify any personal-contribution statements against work you actually performed.
