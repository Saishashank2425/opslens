import { useEffect, useState } from "react";
import { getDashboardSummary } from "../api/dashboard.js";
import { listIncidents } from "../api/incidents.js";
import { listServices } from "../api/services.js";
import ServiceTopology from "../components/ServiceTopology.jsx";
import {
  EmptyState,
  LoadingState,
  Notice,
  PageHeader,
  SeverityPill,
  StatusPill,
} from "../components/Feedback.jsx";

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function MetricCard({ label, value, note, accent }) {
  return (
    <article className={`metric-card ${accent ?? ""}`}>
      <p className="metric-label">{label}</p>
      <p className="metric-value">{value}</p>
      <p className="metric-note">{note}</p>
    </article>
  );
}

export default function DashboardPage({
  refreshKey,
  onCreateIncident,
  onOpenIncident,
  onGoServices,
}) {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      getDashboardSummary({ from: new Date(Date.now() - days * 86400000).toISOString() }),
      listIncidents({ limit: 5 }),
      listServices(),
    ])
      .then(([dashboard, incidents, registeredServices]) => {
        if (!active) return;
        setSummary(dashboard);
        setRecent(incidents.data);
        setServices(registeredServices);
        setError("");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey, days]);

  const statusCounts = summary?.statusCounts ?? {};
  const severityCounts = summary?.severityCounts ?? {};
  const maxSeverity = Math.max(1, ...Object.values(severityCounts));

  return (
    <>
      <PageHeader
        eyebrow="OPERATIONS OVERVIEW"
        title="Incident command"
        description="Select a service to trace which parts of the system depend on it."
        action={
          <button className="button button-primary" onClick={onCreateIncident}>
            <span aria-hidden="true">+</span> Create incident
          </button>
        }
      />
      {error && <Notice>{error} Check the API connection and try again.</Notice>}
      {loading ? (
        <LoadingState label="Loading operations summary..." />
      ) : summary ? (
        <>
          <div className="overview-period">
            <h2>Response metrics</h2>
            <div role="group" aria-label="Metrics period">
              {[1, 7, 30].map((period) => (
                <button key={period} aria-pressed={days === period} onClick={() => setDays(period)}>
                  {period === 1 ? "24 hours" : period + " days"}
                </button>
              ))}
            </div>
          </div>
          <div className="metric-grid">
            <MetricCard
              label="Active incidents"
              value={summary.totals.activeIncidents}
              note={`${statusCounts.open ?? 0} open · ${statusCounts.investigating ?? 0} investigating`}
              accent="metric-accent-amber"
            />
            <MetricCard
              label="Resolved"
              value={summary.totals.incidentsResolvedInWindow}
              note="Resolved in selected window"
              accent="metric-accent-green"
            />
            <MetricCard
              label="Alert occurrences"
              value={summary.totals.totalAlertOccurrences}
              note={`${summary.totals.duplicateAlertsConsolidated} duplicates consolidated`}
              accent="metric-accent-blue"
            />
            <MetricCard
              label="Mean time to resolve"
              value={summary.mttrHours === null ? "—" : `${summary.mttrHours}h`}
              note="Measured from first alert occurrence"
              accent="metric-accent-blue"
            />
          </div>

          <ServiceTopology
            services={services}
            onOpenServices={onGoServices}
          />

          <div className="dashboard-grid">
            <section className="surface-card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">CURRENT WINDOW</p>
                  <h2>Incident distribution</h2>
                </div>
                <span className="range-label">{days === 1 ? "Last 24 hours" : "Last " + days + " days"} · UTC</span>
              </div>
              <div className="distribution-grid">
                <div>
                  <h3>Status</h3>
                  {["open", "investigating", "resolved"].map((status) => (
                    <div className="distribution-row" key={status}>
                      <span className={`distribution-dot dot-${status}`} />
                      <span className="distribution-name">{status}</span>
                      <strong>{statusCounts[status] ?? 0}</strong>
                    </div>
                  ))}
                </div>
                <div>
                  <h3>Severity</h3>
                  {["critical", "high", "medium", "low"].map((severity) => (
                    <div className="severity-row" key={severity}>
                      <span className="severity-name">{severity}</span>
                      <span className="severity-track">
                        <span
                          className={`severity-fill fill-${severity}`}
                          style={{
                            width: `${((severityCounts[severity] ?? 0) / maxSeverity) * 100}%`,
                          }}
                        />
                      </span>
                      <strong>{severityCounts[severity] ?? 0}</strong>
                    </div>
                  ))}
                </div>
              </div>
              <p className="metric-footnote">
                {summary.totals.incidentsCreated} incidents created in this period.
                Counts use a UTC start-inclusive, end-exclusive window.
              </p>
            </section>

            <section className="surface-card">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">LATEST ACTIVITY</p>
                  <h2>Recent incidents</h2>
                </div>
                <button className="button button-quiet" onClick={() => onOpenIncident(null)}>
                  View all
                </button>
              </div>
              {recent.length === 0 ? (
                <EmptyState title="No incidents yet">
                  New incidents and alert activity will appear here.
                </EmptyState>
              ) : (
                <div className="recent-list">
                  {recent.map((incident) => (
                    <button
                      className="recent-item"
                      key={incident._id}
                      onClick={() => onOpenIncident(incident._id)}
                    >
                      <span className="recent-item-main">
                        <strong>{incident.title}</strong>
                        <span>{incident.serviceId?.name ?? "Unknown service"} · {dateLabel(incident.createdAt)}</span>
                      </span>
                      <span className="recent-item-tags">
                        <SeverityPill severity={incident.severity} />
                        <StatusPill status={incident.status} />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      ) : (
        <EmptyState title="Summary is unavailable">
          The dashboard will appear after the API and database are connected.
        </EmptyState>
      )}
    </>
  );
}
