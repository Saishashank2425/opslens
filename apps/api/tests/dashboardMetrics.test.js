import { describe, expect, it } from "vitest";
import {
  formatDashboardSummary,
  getUtcWindow,
} from "../src/services/dashboardMetrics.js";

describe("dashboard analytics", () => {
  it("uses a 30-day UTC window by default", () => {
    const now = new Date("2026-12-15T10:00:00.000Z");
    const window = getUtcWindow({}, now);

    expect(window.from.toISOString()).toBe("2026-11-15T10:00:00.000Z");
    expect(window.to.toISOString()).toBe("2026-12-15T10:00:00.000Z");
  });

  it("returns grouped counts, alert totals, and first-seen MTTR", () => {
    const summary = formatDashboardSummary({
      window: {
        from: new Date("2026-01-01T00:00:00.000Z"),
        to: new Date("2026-02-01T00:00:00.000Z"),
      },
      statusRows: [
        { _id: "open", count: 2 },
        { _id: "resolved", count: 1 },
      ],
      severityRows: [{ _id: "critical", count: 1 }, { _id: "low", count: 2 }],
      resolution: { count: 1, averageDurationMs: 90 * 60 * 1000 },
      occurrences: {
        totalAlertOccurrences: 7,
        duplicateAlertsConsolidated: 4,
      },
    });

    expect(summary.totals).toEqual({
      incidentsCreated: 3,
      activeIncidents: 2,
      resolvedIncidents: 1,
      incidentsResolvedInWindow: 1,
      totalAlertOccurrences: 7,
      duplicateAlertsConsolidated: 4,
    });
    expect(summary.statusCounts.investigating).toBe(0);
    expect(summary.severityCounts.medium).toBe(0);
    expect(summary.mttrHours).toBe(1.5);
    expect(summary.window.semantics).toBe("[from, to) in UTC");
  });

  it("returns null MTTR and zero occurrence totals for an empty window", () => {
    const summary = formatDashboardSummary({
      window: {
        from: new Date("2026-01-01T00:00:00.000Z"),
        to: new Date("2026-02-01T00:00:00.000Z"),
      },
      statusRows: [],
      severityRows: [],
      resolution: undefined,
      occurrences: undefined,
    });

    expect(summary.mttrHours).toBeNull();
    expect(summary.totals.totalAlertOccurrences).toBe(0);
    expect(summary.totals.duplicateAlertsConsolidated).toBe(0);
  });

  it("rejects an empty or reversed UTC window", () => {
    expect(() =>
      getUtcWindow({
        from: "2026-02-01T00:00:00.000Z",
        to: "2026-01-01T00:00:00.000Z",
      }),
    ).toThrowError("The UTC date window must have a valid start earlier than its end");
  });
});
