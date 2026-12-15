# ADR 0001: Modular monolith with npm workspaces

- **Status:** Accepted
- **Context:** The assessment needs a React UI and Express API that can be understood and demonstrated within a short deadline.
- **Decision:** Keep one repository and use `apps/api` and `apps/web` npm workspaces, with a single lockfile and independent application entry points.
- **Alternatives:** Split into repositories/microservices; place UI and API in one unstructured package.
- **Consequences:** UI/API boundaries stay clear while development/CI remain simple. Each workspace can be built/tested separately, but they share repository-level tooling.
