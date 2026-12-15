# ADR 0007: Upgrade Mongoose to a patched major release

- **Status:** Accepted
- **Context:** The initial dependency audit reported two critical advisories in the transitive MongoDB Node.js driver. The advisory fix available through the supported dependency tree required Mongoose 9.
- **Decision:** Upgrade Mongoose to the patched 9.x release, constrain Node to supported 20.19+ or 22.12+ lines, refresh the lockfile, and rerun lint, tests, build, and the dependency audit.
- **Alternatives:** Keep the vulnerable driver; force an incompatible transitive MongoDB driver override; accept a major upgrade without updating the Node engine floor.
- **Consequences:** `npm audit` reports zero vulnerabilities at the time of final verification. The major upgrade is exercised by unit/API tests and builds; real Atlas integration remains opt-in and could not be completed while SRV resolution failed.
