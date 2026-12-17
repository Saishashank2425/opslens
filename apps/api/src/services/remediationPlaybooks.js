const playbooks = [
  {
    id: "database-connectivity",
    match: /\b(database|db|connection|connectivity)\b/i,
    title: "Restore database connectivity",
    problemDescription:
      "The application cannot establish a stable connection to its database.",
    recommendedAction:
      "Check database reachability, connection limits, credentials, and recent network changes; restore the approved connection path.",
    riskLevel: "high",
    requiredPermissions: [
      "Database monitoring access",
      "Network configuration review access",
    ],
    expectedRecoveryOutcome:
      "The application can establish database connections and complete a read/write health check.",
    verificationSteps: [
      "Confirm the database endpoint is reachable.",
      "Run a read/write health check from the application service.",
      "Confirm connection errors have stopped.",
    ],
  },
  {
    id: "application-unavailable",
    match: /\b(unavailable|unreachable|outage|crash|not responding)\b/i,
    title: "Restore application availability",
    problemDescription:
      "The application service is not responding to its health checks.",
    recommendedAction:
      "Review the latest deployment and service logs, then restore the last known healthy application configuration.",
    riskLevel: "medium",
    requiredPermissions: ["Application deployment review access"],
    expectedRecoveryOutcome:
      "The application responds successfully to its configured health check.",
    verificationSteps: [
      "Confirm the application process is available.",
      "Request the application health endpoint.",
      "Check dependent service calls for new failures.",
    ],
  },
  {
    id: "high-cpu",
    match: /\b(cpu|processor)\b/i,
    title: "Reduce sustained CPU pressure",
    problemDescription:
      "CPU utilization is high enough to threaten request latency or service availability.",
    recommendedAction:
      "Identify the resource-heavy workload, compare it with recent changes, and use the approved capacity or traffic controls.",
    riskLevel: "medium",
    requiredPermissions: [
      "Service metrics read access",
      "Capacity change approval",
    ],
    expectedRecoveryOutcome:
      "CPU utilization returns to the service's agreed operating range without increasing errors.",
    verificationSteps: [
      "Compare CPU utilization with the recent baseline.",
      "Check request latency and error rate.",
      "Confirm utilization remains stable through the observation window.",
    ],
  },
  {
    id: "memory-exhaustion",
    match: /\b(memory|oom|out of memory|heap)\b/i,
    title: "Recover from memory exhaustion",
    problemDescription:
      "Memory pressure or an out-of-memory condition is disrupting the service.",
    recommendedAction:
      "Inspect memory growth and recent deployments, then use the approved restart or capacity procedure after preserving diagnostic evidence.",
    riskLevel: "high",
    requiredPermissions: [
      "Service metrics read access",
      "Runtime restart approval",
    ],
    expectedRecoveryOutcome:
      "The service remains healthy with memory usage below its configured limit.",
    verificationSteps: [
      "Check memory use and restart or crash events.",
      "Confirm the service health check passes.",
      "Observe memory use for renewed growth.",
    ],
  },
];

export function selectRemediationPlaybook(incident) {
  const text = `${incident.title} ${incident.description ?? ""}`;
  return playbooks.find((playbook) => playbook.match.test(text)) ?? null;
}
