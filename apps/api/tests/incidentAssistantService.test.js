import { afterEach, describe, expect, it, vi } from "vitest";

const { getIncident, getBlastRadius, selectRemediationPlaybook } = vi.hoisted(() => ({
  getIncident: vi.fn(),
  getBlastRadius: vi.fn(),
  selectRemediationPlaybook: vi.fn(),
}));

vi.mock("../src/services/incident.service.js", () => ({ getIncident }));
vi.mock("../src/services/service.service.js", () => ({ getBlastRadius }));
vi.mock("../src/services/remediationPlaybooks.js", () => ({
  selectRemediationPlaybook,
}));

import { explainIncident } from "../src/services/incidentAssistant.service.js";

afterEach(() => {
  vi.resetAllMocks();
});

describe("explainIncident", () => {
  const incident = {
    _id: "incident-id",
    title: "Database unavailable",
    description: "Connection attempts are timing out",
    severity: "critical",
    status: "investigating",
    occurrenceCount: 3,
    serviceId: { _id: "database-id", name: "Orders DB", description: "Order store" },
  };
  const blastRadius = {
    service: { name: "Orders DB" },
    affectedServices: [
      { name: "Checkout", depth: 1 },
      { name: "Storefront", depth: 2 },
    ],
  };

  it("builds factual context and returns validated provider analysis", async () => {
    getIncident.mockResolvedValue(incident);
    getBlastRadius.mockResolvedValue(blastRadius);
    selectRemediationPlaybook.mockReturnValue({
      title: "Restore database connectivity",
      problemDescription: "Database connectivity is unstable.",
      recommendedAction: "Check reachability and connection limits.",
      verificationSteps: ["Run a read/write health check."],
    });
    const provider = vi.fn().mockResolvedValue({
      explanation: "The database is timing out.",
      businessImpact: "Checkout and Storefront may be affected.",
      causeHypotheses: ["A network issue may be involved."],
      investigationSteps: ["Check database reachability."],
      recommendedActions: ["Use the approved runbook."],
    });

    const result = await explainIncident(
      "incident-id",
      { geminiApiKey: "key" },
      provider,
    );

    expect(result.source).toBe("gemini");
    expect(provider.mock.calls[0][0]).toMatchObject({
      incident: { occurrenceCount: 3, severity: "critical" },
      potentiallyAffectedServices: [
        { name: "Checkout", dependencyDepth: 1, impact: "direct" },
        { name: "Storefront", dependencyDepth: 2, impact: "indirect potential" },
      ],
      matchingPlaybook: { title: "Restore database connectivity" },
    });
  });

  it("returns clearly marked rule-based analysis without a provider key", async () => {
    getIncident.mockResolvedValue(incident);
    getBlastRadius.mockResolvedValue(blastRadius);
    selectRemediationPlaybook.mockReturnValue(null);
    const provider = vi.fn();

    const result = await explainIncident("incident-id", { geminiApiKey: "" }, provider);

    expect(result.source).toBe("rule_based");
    expect(result.analysis.causeHypotheses.join(" ")).toContain("does not establish a root cause");
    expect(result.analysis.businessImpact).toContain("not confirm");
    expect(provider).not.toHaveBeenCalled();
  });

  it("falls back when provider errors and keeps incident failures visible", async () => {
    getIncident.mockResolvedValue(incident);
    getBlastRadius.mockResolvedValue(blastRadius);
    selectRemediationPlaybook.mockReturnValue(null);

    const result = await explainIncident(
      "incident-id",
      { geminiApiKey: "key" },
      vi.fn().mockRejectedValue(new Error("provider unavailable")),
    );
    expect(result.source).toBe("rule_based");

    getIncident.mockRejectedValueOnce(new Error("incident lookup failed"));
    await expect(
      explainIncident("incident-id", { geminiApiKey: "" }),
    ).rejects.toThrow("incident lookup failed");
  });
});
