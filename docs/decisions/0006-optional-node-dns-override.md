# ADR 0006: Optional Node.js DNS resolver override

- **Status:** Accepted
- **Context:** Windows system DNS resolved Atlas SRV records while Node.js default SRV resolution returned `ECONNREFUSED`.
- **Decision:** Allow an optional comma-separated `DNS_SERVERS` environment variable. Call Node `dns.setServers()` before Mongoose connects only when configured.
- **Alternatives:** Hardcode a public resolver; change machine-wide DNS; remove Atlas SRV use.
- **Consequences:** Default Node/system resolver behavior is unchanged. The operator controls resolver choice and responsibility; the override affects DNS behavior process-wide. Actual Atlas connection still depends on resolver reachability and Atlas network/database configuration.
