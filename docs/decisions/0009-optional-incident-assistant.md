# ADR 0009: Optional read-only incident assistant

## Status

Accepted

## Context

Incident data and the existing BFS dependency analysis are useful context for reviewers who are newer to operations, but the core product should not depend on an external AI service or permit model actions.

## Decision

Add a read-only assistant endpoint backed optionally by Gemini using Node's built-in `fetch`. Assemble context from persisted incident/service data, existing blast-radius results, and a matching predefined playbook. Validate the response shape and sizes before returning it. If the key is absent or the provider fails, return deterministic rule-based guidance. The UI discloses external context transfer when Gemini is enabled and marks root causes as hypotheses.

## Consequences

- No SDK, new dependency, database field, or model-driven mutation is introduced.
- Gemini API credentials remain on the server and are not sent to the browser.
- Incident context leaves the local API only when the optional key is configured and the user requests analysis.
- A timeout and small process-local rate limiter bound provider requests; neither provides a production security boundary.
- The app still has no authentication/authorization and remains local assessment software.

## Alternatives considered

- **Require an LLM for analysis:** rejected because it would make core usage dependent on credentials/network availability.
- **Use an agent framework or expose tools to the model:** rejected because the feature is explanatory and must not execute actions.
- **Add a provider SDK:** rejected because the REST request is small and native `fetch` avoids another dependency.
