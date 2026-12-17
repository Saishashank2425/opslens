# ADR 0003: Service-owned dependencies and BFS impact traversal

- **Status:** Accepted
- **Context:** The impact view needs transitive dependent services and shortest depth.
- **Decision:** Each service stores ObjectId references to services it consumes. For a failed service, reverse those links and perform BFS with a visited set.
- **Alternatives:** Separate edge documents; precompute transitive closure; graph database.
- **Consequences:** The model and queries are straightforward for a small graph, and BFS returns shortest depth in `O(V + E)`. Dependency checks and delete/reference checks are check-then-write, so concurrent graph edits or incident inserts can race; write transactions/serialization are deferred.
