# ADR 0004: Embed activity in incident documents

- **Status:** Accepted
- **Context:** Incident creation, duplicate occurrence, and lifecycle changes need an ordered history.
- **Decision:** Store activity entries in an Incident document and update duplicate count, last-seen time, and event atomically.
- **Alternatives:** Separate activity collection with transactions; external event store.
- **Consequences:** The normal updates remain single-document writes and timeline reads are simple. Very large timelines can approach MongoDB's document-size limit and may require archival/separate storage later.
