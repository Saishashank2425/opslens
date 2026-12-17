import { afterEach, describe, expect, it, vi } from "vitest";
import { Incident } from "../src/models/Incident.js";
import { getDashboardSummary } from "../src/services/dashboard.service.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getDashboardSummary", () => {
  it("aggregates the requested time window and resolved MTTR", async () => {
    const pipelines = [];
    vi.spyOn(Incident, "aggregate").mockImplementation(async (pipeline) => {
      pipelines.push(pipeline);
      if (pipeline[0].$match?.createdAt) {
        return [
          {
            statusRows: [{ _id: "investigating", count: 2 }],
            severityRows: [{ _id: "high", count: 2 }],
          },
        ];
      }
      if (pipeline[0].$match?.status === "resolved") {
        return [{ count: 2, averageDurationMs: 3_600_000 }];
      }
      return [{ totalAlertOccurrences: 5, duplicateAlertsConsolidated: 3 }];
    });

    const summary = await getDashboardSummary({
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-02-01T00:00:00.000Z",
    });

    expect(summary.totals.activeIncidents).toBe(2);
    expect(summary.totals.incidentsResolvedInWindow).toBe(2);
    expect(summary.totals.totalAlertOccurrences).toBe(5);
    expect(summary.mttrHours).toBe(1);
    expect(Incident.aggregate).toHaveBeenCalledTimes(3);
    expect(pipelines[1][1].$project.durationMs).toEqual({
      $subtract: ["$resolvedAt", "$firstSeenAt"],
    });
  });
});
