import { ApiError } from "../utils/ApiError.js";

const WINDOW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const statuses = ["open", "investigating", "resolved"];
const severities = ["low", "medium", "high", "critical"];

export function getUtcWindow(query, now = new Date()) {
  const to = query.to ? new Date(query.to) : now;
  const from = query.from
    ? new Date(query.from)
    : new Date(to.getTime() - WINDOW_DAYS * DAY_MS);

  if (
    Number.isNaN(from.getTime()) ||
    Number.isNaN(to.getTime()) ||
    from >= to
  ) {
    throw new ApiError(
      400,
      "INVALID_DATE_WINDOW",
      "The UTC date window must have a valid start earlier than its end",
    );
  }

  return { from, to };
}

function zeroCounts(values) {
  return Object.fromEntries(values.map((value) => [value, 0]));
}

function mapCounts(rows, keys) {
  const counts = zeroCounts(keys);
  for (const row of rows) {
    if (Object.hasOwn(counts, row._id)) {
      counts[row._id] = row.count;
    }
  }
  return counts;
}

export function formatDashboardSummary({
  window,
  statusRows,
  severityRows,
  resolution,
  occurrences,
}) {
  const statusCounts = mapCounts(statusRows, statuses);
  const severityCounts = mapCounts(severityRows, severities);
  const resolvedCount = resolution?.count ?? 0;
  const mttrHours =
    resolvedCount > 0
      ? Number((resolution.averageDurationMs / (60 * 60 * 1000)).toFixed(2))
      : null;

  return {
    window: {
      from: window.from.toISOString(),
      to: window.to.toISOString(),
      semantics: "[from, to) in UTC",
    },
    totals: {
      incidentsCreated: Object.values(statusCounts).reduce(
        (total, count) => total + count,
        0,
      ),
      activeIncidents: statusCounts.open + statusCounts.investigating,
      resolvedIncidents: statusCounts.resolved,
      incidentsResolvedInWindow: resolvedCount,
      totalAlertOccurrences: occurrences?.totalAlertOccurrences ?? 0,
      duplicateAlertsConsolidated:
        occurrences?.duplicateAlertsConsolidated ?? 0,
    },
    statusCounts,
    severityCounts,
    mttrHours,
  };
}
