# ADR 0008: Product site and isolated interactive demo

## Status

Accepted

## Context

The assessment benefits from a clear product introduction and an immediate, guided experience. Authentication, cloud integrations, and real infrastructure changes remain out of scope. A frontend-only simulation would not demonstrate the existing service graph, incident deduplication, timeline, and persistence behavior.

## Decision

Add a public OpsLens landing page with original visual assets and a direct link to `/app?view=demo`. Keep sign-in and registration informational until authentication is implemented. Build the e-commerce walkthrough on the existing API and MongoDB models, using explicitly demo-scoped services and incidents. Reuse existing incident creation/deduplication and BFS impact behavior. Store playbook recommendations and local decisions on demo incidents; execute and verify only simulated outcomes.

Normal service and incident queries exclude demo records, and normal incident creation rejects demo services. Registered operational services default to `healthStatus: "unknown"` so the application does not assert live health without monitoring.

## Consequences

- Reviewers can exercise a persisted failure-to-resolution walkthrough without AWS credentials or an account.
- Demo data is separated at the query/service layer but is not a security or tenant boundary; the no-auth API must remain local-only.
- Demo remediation approval is a local UI action, not an authenticated or authorized operator decision.
- Simulated verification changes only demo service state and incident status. No actual infrastructure mutation or health probe occurs.
- API/database startup is still required, and concurrent seed/reset versus demo mutations are not transactional.
- Screenshot-based visual verification and live MongoDB walkthroughs must be reported separately and only when actually performed.

## Alternatives considered

- **Frontend-only fake state:** rejected because it would bypass persisted incident and dependency behavior.
- **Real cloud remediation/integration:** rejected because it needs credentials, authorization, safety controls, and exceeds the assessment scope.
- **Implement authentication first:** rejected because the assessment explicitly prioritizes the core workflows and does not require user accounts.
