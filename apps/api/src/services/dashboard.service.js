import { scope } from "../middleware/workspace.js";
import { Incident } from "../models/Incident.js";
import {
  formatDashboardSummary,
  getUtcWindow,
} from "./dashboardMetrics.js";

export async function getDashboardSummary(query) {
  const window = getUtcWindow(query);
  const range = { $gte: window.from, $lt: window.to };

  const [incidentGroups, resolutionRows, occurrenceRows] = await Promise.all([
    Incident.aggregate([
      { $match: { ...scope(), createdAt: range } },
      {
        $facet: {
          statusRows: [
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ],
          severityRows: [
            { $group: { _id: "$severity", count: { $sum: 1 } } },
          ],
        },
      },
    ]),
    Incident.aggregate([
      {
        $match: {
          ...scope(),
          status: "resolved",
          resolvedAt: range,
        },
      },
      {
        $project: {
          durationMs: { $subtract: ["$resolvedAt", "$firstSeenAt"] },
        },
      },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          averageDurationMs: { $avg: "$durationMs" },
        },
      },
    ]),
    Incident.aggregate([
      { $match: { ...scope() } },
      { $unwind: "$activity" },
      {
        $match: {
          "activity.type": {
            $in: ["incident.created", "alert.duplicate"],
          },
          "activity.createdAt": range,
        },
      },
      {
        $group: {
          _id: null,
          totalAlertOccurrences: { $sum: 1 },
          duplicateAlertsConsolidated: {
            $sum: {
              $cond: [
                { $eq: ["$activity.type", "alert.duplicate"] },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  const groups = incidentGroups[0] ?? {};
  return formatDashboardSummary({
    window,
    statusRows: groups.statusRows ?? [],
    severityRows: groups.severityRows ?? [],
    resolution: resolutionRows[0],
    occurrences: occurrenceRows[0],
  });
}
