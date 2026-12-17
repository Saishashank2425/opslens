import { afterEach, describe, expect, it, vi } from "vitest";

const { incidentFindOne, serviceFindOne } = vi.hoisted(() => ({
  incidentFindOne: vi.fn(),
  serviceFindOne: vi.fn(),
}));

vi.mock("../src/models/Incident.js", () => ({
  Incident: { findOne: incidentFindOne },
}));
vi.mock("../src/models/Service.js", () => ({
  Service: { findOne: serviceFindOne },
}));

import {
  decideRemediation,
  executeRemediation,
  recommendRemediation,
  verifyRemediation,
} from "../src/services/remediation.service.js";

afterEach(() => {
  vi.clearAllMocks();
});

function makeIncident({ status = "open", actions = [] } = {}) {
  const remediationActions = [...actions];
  remediationActions.id = (id) =>
    remediationActions.find((action) => action._id === id);
  return {
    _id: "incident-demo",
    serviceId: "service-demo",
    title: "Database connectivity failure",
    description: "Connection errors",
    status,
    activity: [],
    resolutionNotes: "",
    resolvedAt: null,
    remediationActions,
    save: vi.fn().mockResolvedValue(undefined),
  };
}

function makeAction(status = "recommended") {
  return {
    _id: "action-demo",
    playbookId: "database-connectivity",
    title: "Restore database connectivity",
    status,
    outcome: "",
  };
}

describe("simulated remediation workflow", () => {
  it("persists one matched recommendation and timeline event", async () => {
    const incident = makeIncident();
    incidentFindOne.mockResolvedValue(incident);

    const action = await recommendRemediation("incident-demo");

    expect(action.status).toBe("recommended");
    expect(incident.remediationActions).toHaveLength(1);
    expect(incident.activity[0].type).toBe("remediation.recommended");
    expect(incident.save).toHaveBeenCalledOnce();
  });

  it("records operator approval before allowing simulated execution", async () => {
    const action = makeAction();
    const incident = makeIncident({ actions: [action] });
    incidentFindOne.mockResolvedValue(incident);

    await decideRemediation("incident-demo", "action-demo", "approve");

    expect(action.status).toBe("approved");
    expect(action.decisionBy).toBe("Local demo operator");
    await executeRemediation("incident-demo", "action-demo");
    expect(action.status).toBe("executed");
    expect(action.outcome).toContain("No infrastructure was changed");
  });

  it("does not execute a rejected action or execute an action twice", async () => {
    const rejected = makeAction("rejected");
    incidentFindOne.mockResolvedValue(makeIncident({ actions: [rejected] }));
    await expect(
      executeRemediation("incident-demo", "action-demo"),
    ).rejects.toMatchObject({ status: 409, code: "INVALID_REMEDIATION_STATE" });

    const executed = makeAction("executed");
    incidentFindOne.mockResolvedValue(makeIncident({ actions: [executed] }));
    await expect(
      executeRemediation("incident-demo", "action-demo"),
    ).rejects.toMatchObject({ status: 409, code: "INVALID_REMEDIATION_STATE" });
  });

  it("resolves only after a successful simulated health check", async () => {
    const action = makeAction("executed");
    const incident = makeIncident({ actions: [action] });
    const service = { healthStatus: "failed", save: vi.fn() };
    incidentFindOne.mockResolvedValue(incident);
    serviceFindOne.mockResolvedValue(service);

    await verifyRemediation("incident-demo", "action-demo", "healthy");

    expect(service.healthStatus).toBe("healthy");
    expect(incident.status).toBe("resolved");
    expect(incident.resolutionNotes).toContain("no infrastructure was changed");
    expect(action.status).toBe("verified");
  });

  it("keeps a failed incident active and records escalation after failed verification", async () => {
    const action = makeAction("executed");
    const incident = makeIncident({ actions: [action] });
    const service = { healthStatus: "failed", save: vi.fn() };
    incidentFindOne.mockResolvedValue(incident);
    serviceFindOne.mockResolvedValue(service);

    await verifyRemediation("incident-demo", "action-demo", "unhealthy");

    expect(incident.status).toBe("open");
    expect(action.status).toBe("verification_failed");
    expect(action.outcome).toContain("escalate");
    expect(incident.activity.at(-1).type).toBe(
      "remediation.verification_failed",
    );
  });
});
