import { scope } from "../middleware/workspace.js";
import { Incident } from "../models/Incident.js";
import { Service } from "../models/Service.js";
import { ApiError } from "../utils/ApiError.js";
import { assertStatusTransition } from "./incidentRules.js";
import { selectRemediationPlaybook } from "./remediationPlaybooks.js";

async function findDemoIncident(incidentId) {
  const incident = await Incident.findOne({
    _id: incidentId,
    ...scope(true),
  });
  if (!incident) {
    throw new ApiError(404, "DEMO_INCIDENT_NOT_FOUND", "Demo incident not found");
  }
  return incident;
}

function findAction(incident, actionId) {
  const action = incident.remediationActions.id(actionId);
  if (!action) {
    throw new ApiError(
      404,
      "REMEDIATION_NOT_FOUND",
      "Remediation recommendation not found",
    );
  }
  return action;
}

function invalidActionState() {
  return new ApiError(
    409,
    "INVALID_REMEDIATION_STATE",
    "This remediation action is not available in its current state",
  );
}

function addActivity(incident, type, message, createdAt) {
  incident.activity.push({ type, message, createdAt });
}

export async function recommendRemediation(incidentId) {
  const incident = await findDemoIncident(incidentId);
  if (!["open", "investigating"].includes(incident.status)) {
    throw invalidActionState();
  }

  const playbook = selectRemediationPlaybook(incident);
  if (!playbook) {
    throw new ApiError(
      422,
      "NO_REMEDIATION_MATCH",
      "No recovery playbook matches this incident",
    );
  }

  const existing = incident.remediationActions.find(
    (action) => action.playbookId === playbook.id,
  );
  if (existing) return existing;

  const recommendedAt = new Date();
  incident.remediationActions.push({
    playbookId: playbook.id,
    isSimulation: true,
    title: playbook.title,
    problemDescription: playbook.problemDescription,
    recommendedAction: playbook.recommendedAction,
    riskLevel: playbook.riskLevel,
    requiredPermissions: playbook.requiredPermissions,
    expectedRecoveryOutcome: playbook.expectedRecoveryOutcome,
    verificationSteps: playbook.verificationSteps,
    status: "recommended",
    recommendedAt,
  });
  addActivity(
    incident,
    "remediation.recommended",
    `Simulated playbook recommended: ${playbook.title}`,
    recommendedAt,
  );
  await incident.save();
  return incident.remediationActions.at(-1);
}

export async function decideRemediation(incidentId, actionId, decision) {
  const incident = await findDemoIncident(incidentId);
  const action = findAction(incident, actionId);
  if (action.status !== "recommended") throw invalidActionState();

  const decidedAt = new Date();
  action.status = decision === "approve" ? "approved" : "rejected";
  action.decisionBy = "Local demo operator";
  action.decidedAt = decidedAt;
  const decisionMessage = decision === "approve" ? "approved" : "rejected";
  addActivity(
    incident,
    `remediation.${action.status}`,
    `Local demo operator ${decisionMessage} the simulated remediation`,
    decidedAt,
  );
  await incident.save();
  return action;
}

export async function executeRemediation(incidentId, actionId) {
  const incident = await findDemoIncident(incidentId);
  const action = findAction(incident, actionId);
  if (action.status !== "approved") throw invalidActionState();

  const executedAt = new Date();
  action.status = "executed";
  action.executedAt = executedAt;
  action.outcome = "Simulated action recorded. No infrastructure was changed.";
  addActivity(
    incident,
    "remediation.executed",
    `Simulated remediation executed: ${action.title}`,
    executedAt,
  );
  await incident.save();
  return action;
}

export async function verifyRemediation(incidentId, actionId, result) {
  const incident = await findDemoIncident(incidentId);
  const action = findAction(incident, actionId);
  if (action.status !== "executed") throw invalidActionState();

  const service = await Service.findOne({
    _id: incident.serviceId,
    ...scope(true),
  });
  if (!service) {
    throw new ApiError(
      404,
      "DEMO_SERVICE_NOT_FOUND",
      "Demo service for this incident was not found",
    );
  }

  const verifiedAt = new Date();
  action.verifiedAt = verifiedAt;
  if (result === "healthy") {
    const resolutionNotes =
      `Simulated recovery verified for ${service.name}; no infrastructure was changed.`;
    assertStatusTransition(incident.status, "resolved", resolutionNotes);

    service.healthStatus = "healthy";
    await service.save();

    action.status = "verified";
    action.outcome =
      "Simulated health check passed. The demo service is marked healthy.";
    incident.status = "resolved";
    incident.resolutionNotes = resolutionNotes;
    incident.resolvedAt = verifiedAt;
    addActivity(
      incident,
      "remediation.verified",
      "Simulated post-remediation health check passed",
      verifiedAt,
    );
    addActivity(
      incident,
      "incident.resolved",
      "Incident resolved after simulated health verification",
      verifiedAt,
    );
  } else {
    service.healthStatus = "failed";
    await service.save();

    action.status = "verification_failed";
    action.outcome =
      "Simulated health check failed. Keep the incident active and escalate to the owning team.";
    addActivity(
      incident,
      "remediation.verification_failed",
      "Simulated health check failed; escalate to the owning team",
      verifiedAt,
    );
  }

  await incident.save();
  return incident;
}
