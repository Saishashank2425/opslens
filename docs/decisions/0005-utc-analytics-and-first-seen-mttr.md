# ADR 0005: UTC windows and first-seen MTTR

- **Status:** Accepted
- **Context:** Dashboard metrics need consistent date boundaries and a meaningful incident duration.
- **Decision:** Normalize date inputs to UTC instants and use `[from,to)` windows. MTTR is the arithmetic mean of `resolvedAt - firstSeenAt` for records resolved in the window. Occurrence totals use creation/duplicate activity timestamps.
- **Alternatives:** Local-time dates; inclusive end dates; duration from `createdAt`; cumulative lifetime counts.
- **Consequences:** Adjacent windows do not double-count boundary events, and delayed alert ingestion is included in user-perceived resolution time. API documentation distinguishes created-in-window incident cohorts from resolved-in-window MTTR counts.
