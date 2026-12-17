# ADR 0002: Service-scoped active-only alert deduplication

- **Status:** Accepted
- **Context:** Repeated alerts for an ongoing incident should increment counts, while the same failure after resolution should start a new incident. External signatures may collide across services.
- **Decision:** Normalize the fingerprint, pair it with `serviceId`, and enforce a compound unique partial index only for `open` and `investigating`. Duplicate updates use one `findOneAndUpdate` with `$inc`, `$set`, and `$push`; unique-index races retry the active match.
- **Alternatives:** Global unique fingerprints; fuzzy title matching; a separate alert-ingestion/event service.
- **Consequences:** Same alert signatures are isolated by service; resolving releases the uniqueness slot for recurrence. Fingerprint fallback from normalized title is deterministic but may group generic titles. Real Mongo integration tests are opt-in and necessary to verify actual server/index behavior.
