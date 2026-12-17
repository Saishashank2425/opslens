import { getIncident } from "./incident.service.js";
import { getBlastRadius } from "./service.service.js";
import { selectRemediationPlaybook } from "./remediationPlaybooks.js";
import { requestGeminiAnalysis } from "./incidentAssistantProvider.js";

function toIncidentContext(incident, blastRadius, playbook) {
  return {
    incident: {
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      status: incident.status,
      occurrenceCount: incident.occurrenceCount,
    },
    service: {
      name: incident.serviceId?.name ?? blastRadius.service.name,
      description: incident.serviceId?.description ?? "",
    },
    potentiallyAffectedServices: blastRadius.affectedServices.map((service) => ({
      name: service.name,
      dependencyDepth: service.depth,
      impact: service.depth === 1 ? "direct" : "indirect potential",
    })),
    matchingPlaybook: playbook
      ? {
          title: playbook.title,
          problemDescription: playbook.problemDescription,
          recommendedAction: playbook.recommendedAction,
          verificationSteps: playbook.verificationSteps,
        }
      : null,
  };
}

function createFallback(context) {
  const { incident, service, potentiallyAffectedServices, matchingPlaybook } = context;
  const impactedNames = potentiallyAffectedServices.map(({ name }) => name);

  return {
    explanation: `${incident.title} is a ${incident.severity}-severity incident for ${service.name}, currently ${incident.status}. It has been reported ${incident.occurrenceCount} time${incident.occurrenceCount === 1 ? "" : "s"}.`,
    businessImpact: impactedNames.length
      ? `The dependency map identifies ${impactedNames.join(", ")} as potentially affected; this does not confirm those services are failing.`
      : "No downstream services are recorded in the dependency map. The available data does not confirm broader business impact.",
    causeHypotheses: matchingPlaybook
      ? [`The reported symptoms may be consistent with ${matchingPlaybook.problemDescription.toLowerCase()} Treat this as a hypothesis and verify it using service health and logs.`]
      : ["The available incident data does not establish a root cause. Treat suspected causes as hypotheses until verified."],
    investigationSteps: [
      `Check the health and recent logs for ${service.name}.`,
      ...(potentiallyAffectedServices.length
        ? [`Check whether the ${impactedNames.join(", ")} services show confirmed failures.`]
        : ["Review recent changes and relevant service logs for evidence of the reported symptom."]),
    ],
    recommendedActions: matchingPlaybook
      ? [matchingPlaybook.recommendedAction, ...matchingPlaybook.verificationSteps]
      : ["Review the service's approved operational runbook and verify recovery with a health check before resolving the incident."],
  };
}

export async function explainIncident(
  incidentId,
  settings,
  provider = requestGeminiAnalysis,
) {
  const incident = await getIncident(incidentId);
  const serviceId = incident.serviceId?._id ?? incident.serviceId;
  const blastRadius = await getBlastRadius(serviceId);
  const playbook = selectRemediationPlaybook(incident);
  const context = toIncidentContext(incident, blastRadius, playbook);

  if (settings.geminiApiKey) {
    try {
      const analysis = await provider(context, settings);
      if (analysis) return { source: "gemini", analysis };
    } catch {
      // Provider failures fall back to deterministic, data-bound guidance.
    }
  }

  return { source: "rule_based", analysis: createFallback(context) };
}
