# OpsLens reviewer walkthrough

## Two-minute demonstration

1. Open [Overview](https://opslens-iota.vercel.app/app). Point out the active and resolved sample incidents. Select PostgreSQL Database and trace a direct dependency to the customer portal through the graph.
2. In Services, create a Dispatch Worker and select Order Service as its dependency. Explain why a dependency cycle is rejected.
3. In Demo, simulate the database connectivity failure. Generate a duplicate alert. Point out that the occurrence count increases on the original incident. Open Incidents and inspect its timeline. Request an explanation using synthetic data only and read the provider label.
4. Return to Demo, select the database incident, recommend remediation, approve, execute and simulate healthy verification. Show the resolved incident and updated Overview. Refresh to demonstrate persistence.
5. Reset the demo and show the original records. Explain that the browser session is temporary and all infrastructure changes are simulated.

## Evidence against the assessment criteria

| Criterion | Weight | Evidence and limits |
|---|---:|---|
| Technical implementation | 25% | Express, MongoDB indexes, React, Vercel and an end-to-end demo. Concurrent reset and graph edits can race. |
| Code quality | 20% | Route validators, controllers, services, scoped persistence and lint. The large DemoPage component could be split by workflow stage. |
| Problem-solving | 15% | Reverse BFS, active alert deduplication and guided recovery. Impact is inferred from dependencies. |
| AI-assisted development | 15% | Five documented Code0 activities with decisions and verification in code0-usage.md. The activity log is developer-supplied evidence. |
| Functionality and testing | 10% | Database integration tests and a production Chromium walkthrough. Provider behavior depends on configuration. |
| Repository and documentation | 10% | Public source, reviewer steps, screenshot, setup, API contracts, ADRs and limitations. |
| Independent understanding | 5% | Use interview-guide.md to rehearse a live trace. Only an interview can establish independent understanding. |
