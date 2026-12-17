import { useEffect, useMemo, useState } from "react";
import {
  decideRemediation,
  executeRemediation,
  getDemoWorkspace,
  initializeDemoWorkspace,
  recommendRemediation,
  resetDemoWorkspace,
  simulateDemoFailure,
  simulateDuplicateAlert,
  verifyRemediation,
} from "../api/demo.js";
import Modal from "../components/Modal.jsx";
import DemoInfrastructureGraph from "../components/DemoInfrastructureGraph.jsx";
import { EmptyState, LoadingState, Notice, PageHeader } from "../components/Feedback.jsx";

const scenarios = [
  { id: "database-connectivity", label: "Database connectivity failure" },
  { id: "application-unavailable", label: "Application unavailable" },
  { id: "high-cpu", label: "High CPU utilization" },
  { id: "memory-exhaustion", label: "Memory exhaustion" },
];

function eventTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function WorkflowStep({ number, title, complete, active }) {
  return (
    <li className={`demo-step${complete ? " demo-step-complete" : ""}${active ? " demo-step-active" : ""}`}>
      <span>{complete ? "✓" : number}</span>
      <strong>{title}</strong>
    </li>
  );
}

function getActiveWorkflowStep(initialized, incident, remediation) {
  if (!initialized || !incident) return 0;
  if (
    incident.status === "resolved" ||
    ["rejected", "verification_failed"].includes(remediation?.status)
  ) {
    return -1;
  }
  if (!remediation) return 2;
  return {
    recommended: 3,
    approved: 4,
    executed: 5,
  }[remediation.status] ?? -1;
}

export default function DemoPage({ onChanged, publicDemo }) {
  const [workspace, setWorkspace] = useState(null);
  const [scenario, setScenario] = useState(scenarios[0].id);
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadWorkspace() {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const state = await getDemoWorkspace();
      setWorkspace(state);
      setSelectedIncidentId((current) =>
        current && state.incidents.some((incident) => incident._id === current)
          ? current
          : state.incidents[0]?._id ?? null,
      );
    } catch (requestError) {
      setWorkspace(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWorkspace();
  }, []);

  const incidents = workspace?.incidents ?? [];
  const currentIncident = useMemo(
    () =>
      incidents.find((incident) => incident._id === selectedIncidentId) ??
      incidents.find((incident) => ["open", "investigating"].includes(incident.status)) ??
      incidents[0] ??
      null,
    [incidents, selectedIncidentId],
  );
  const remediation = currentIncident?.remediationActions?.[0] ?? null;
  const isActive = currentIncident && ["open", "investigating"].includes(currentIncident.status);
  const failedCount =
    workspace?.services.filter((service) => service.healthStatus === "failed").length ?? 0;
  const directImpactCount =
    workspace?.services.filter((service) => service.impactState === "direct").length ?? 0;
  const downstreamImpactCount =
    workspace?.services.filter((service) => service.impactState === "potential").length ?? 0;
  const steps = [
    { title: "Detect", complete: Boolean(currentIncident) },
    { title: "Analyze", complete: Boolean(currentIncident && workspace?.services.length) },
    { title: "Recommend", complete: Boolean(remediation) },
    { title: "Approve", complete: ["approved", "rejected", "executed", "verified", "verification_failed"].includes(remediation?.status) },
    { title: "Execute", complete: ["executed", "verified", "verification_failed"].includes(remediation?.status) },
    { title: "Verify", complete: ["verified", "verification_failed"].includes(remediation?.status) },
    { title: "Resolve", complete: currentIncident?.status === "resolved" },
  ];

  async function runAction(action, successMessage) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await action();
      const createdIncidentId = result?.incident?._id;
      if (createdIncidentId) setSelectedIncidentId(createdIncidentId);
      await loadWorkspace();
      setNotice(successMessage);
      onChanged();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function startDemo() {
    setBusy(true);
    setError("");
    try {
      setWorkspace(await initializeDemoWorkspace());
      setNotice("Isolated e-commerce demo workspace is ready.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetDemo() {
    setConfirmReset(false);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      setWorkspace(await resetDemoWorkspace());
      setSelectedIncidentId(null);
      setNotice("Demo services and incidents were reset.");
      onChanged();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const activeStep = getActiveWorkflowStep(
    workspace?.initialized,
    currentIncident,
    remediation,
  );

  return (
    <div className="demo-workspace">
      <PageHeader
        eyebrow="SIMULATED E-COMMERCE ENVIRONMENT"
        title="Interactive demo"
        description="Choose a failure, generate a repeat alert and guide the affected service through recovery."
        action={
          workspace?.initialized && !loading ? (
            <button className="button button-secondary" disabled={busy} onClick={() => setConfirmReset(true)}>
              Reset demo
            </button>
          ) : null
        }
      />
      {confirmReset && (
        <Modal title={publicDemo ? "Reset your demo?" : "Reset the shared demo?"} onClose={() => setConfirmReset(false)}>
          <p>{publicDemo ? "This replaces your session’s changes with the original sample data." : "This clears the local demo workspace."} Operational records stay unchanged.</p>
          <div className="form-actions">
            <button className="button button-secondary" onClick={() => setConfirmReset(false)}>Cancel</button>
            <button className="button button-primary" onClick={resetDemo}>Confirm reset</button>
          </div>
        </Modal>
      )}
      {workspace?.initialized && !loading && (
        <a className="scenario-link" href="#scenario-controls">Jump to failure controls ↓</a>
      )}
      <Notice tone="info">
        Simulation only. No cloud resources or external infrastructure are changed. {publicDemo ? "Tabs share this browser session. Refresh to see changes made in another tab." : "Demo records are isolated from the main dashboard."}
      </Notice>
      <Notice tone="warning">
        Approvals are simulated. Use fictional data only. No sign-in is required.
      </Notice>
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}

      {loading ? (
        <LoadingState label="Loading the isolated demo workspace..." />
      ) : !workspace ? (
        <section className="demo-start">
          <div className="demo-start-copy">
            <h2>Couldn’t load the demo workspace</h2>
            <p>Retry to fetch the latest records. This won’t repeat any previous action.</p>
            <button className="button button-primary" disabled={busy} onClick={async () => { await loadWorkspace(); onChanged(); }}>Retry loading</button>
          </div>
        </section>
      ) : !workspace.initialized ? (
        <section className="demo-start">
          <div className="demo-start-copy">
            <p className="eyebrow">READY WHEN YOU ARE</p>
            <h2>Explore a small e-commerce service map.</h2>
            <p>
              Start with healthy services, simulate a failure, consolidate a repeat alert,
              then review and approve a recovery recommendation.
            </p>
            <button className="button button-primary" disabled={busy} onClick={startDemo}>
              {busy ? "Preparing demo..." : "Initialize demo workspace"}
            </button>
          </div>
          <div className="demo-start-note">
            <strong>Isolated data</strong>
            <span>Demo services and incidents are stored separately from operational records.</span>
          </div>
        </section>
      ) : (
        <>
          <ol className="demo-workflow" aria-label="Demonstration workflow">
            {steps.map((step, index) => (
              <WorkflowStep
                key={step.title}
                number={index + 1}
                title={step.title}
                complete={step.complete}
                active={activeStep === index}
              />
            ))}
          </ol>

          <section className="demo-map-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">DEPENDENCY MAP</p>
                <h2>Potential impact, not confirmed outage</h2>
              </div>
              <span className="simulated-label">SIMULATED</span>
            </div>
            <DemoInfrastructureGraph services={workspace.services} />
            <p className="demo-impact-summary" role="status" aria-live="polite">
              {failedCount === 0
                ? "No simulated outages. Check service health in Overview."
                : `${failedCount} simulated failure${failedCount === 1 ? "" : "s"} · ${directImpactCount} direct dependent${directImpactCount === 1 ? "" : "s"} · ${downstreamImpactCount} downstream potentially affected`}
            </p>
            <p className="demo-map-note">
              Arrows point from dependencies to the services that rely on them.
              Red marks a simulated failure; orange marks direct dependencies; amber marks downstream potential impact.
            </p>
          </section>

          <div className="demo-workbench" id="scenario-controls">
            <section className="demo-action-panel">
              <p className="eyebrow">1 — CREATE A SCENARIO</p>
              <h2>Simulate infrastructure failure</h2>
              <label className="demo-field">
                Failure type
                <select
                  value={scenario}
                  onChange={(event) => setScenario(event.target.value)}
                  disabled={busy}
                >
                  {scenarios.map((option) => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </label>
              <button
                className="button button-primary"
                disabled={busy}
                onClick={() =>
                  runAction(
                    () => simulateDemoFailure(scenario),
                    "Failure recorded and the service impact recalculated.",
                  )
                }
              >
                {busy ? "Simulating..." : "Simulate failure"}
              </button>
              <p className="demo-small-note">
                The API stores a demo-scoped incident and recalculates affected services.
              </p>
            </section>

            <section className="demo-action-panel">
              <p className="eyebrow">2 — ALERT CONSOLIDATION</p>
              <h2>Repeated signals, one incident</h2>
              {currentIncident ? (
                <>
                  <div className="demo-incident-summary">
                    <span className={`severity-pill severity-${currentIncident.severity}`}>
                      {currentIncident.severity}
                    </span>
                    <strong>{currentIncident.title}</strong>
                    <span>{currentIncident.occurrenceCount} alert {currentIncident.occurrenceCount === 1 ? "occurrence" : "occurrences"}</span>
                  </div>
                  <button
                    className="button button-secondary"
                    disabled={busy || !isActive}
                    onClick={() =>
                      runAction(
                        () => simulateDuplicateAlert(currentIncident._id),
                        "A repeated alert was consolidated into the active incident.",
                      )
                    }
                  >
                    Generate duplicate alert
                  </button>
                </>
              ) : (
                <EmptyState title="No incident yet">
                  Simulate a failure to create a persisted incident.
                </EmptyState>
              )}
            </section>
          </div>

          {currentIncident && (
            <div className="demo-workbench demo-workbench-wide">
              <section className="demo-action-panel demo-remediation-panel">
                <p className="eyebrow">3 — GUIDED RECOVERY</p>
                <h2>{remediation?.title ?? "Review a recovery recommendation"}</h2>
                {remediation ? (
                  <>
                    <p className="demo-problem">{remediation.problemDescription}</p>
                    <p>{remediation.recommendedAction}</p>
                    <dl className="remediation-facts">
                      <div><dt>Risk</dt><dd>{remediation.riskLevel}</dd></div>
                      <div><dt>Expected outcome</dt><dd>{remediation.expectedRecoveryOutcome}</dd></div>
                      <div>
                        <dt>Required permissions</dt>
                        <dd>{remediation.requiredPermissions.join(", ")}</dd>
                      </div>
                    </dl>
                    <div className="verification-steps">
                      <strong>Verification steps</strong>
                      <ol>
                        {remediation.verificationSteps.map((step) => <li key={step}>{step}</li>)}
                      </ol>
                    </div>
                    <p className="simulated-warning">
                      SIMULATION ONLY — no AWS, network, database, or application operation is executed.
                    </p>
                    {remediation.status === "recommended" && (
                      <div className="demo-actions">
                        <button
                          className="button button-primary"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => decideRemediation(currentIncident._id, remediation._id, "approve"),
                              "Local demo approval recorded.",
                            )
                          }
                        >
                          Approve simulated action
                        </button>
                        <button
                          className="button button-secondary"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => decideRemediation(currentIncident._id, remediation._id, "reject"),
                              "Rejection recorded in the incident timeline.",
                            )
                          }
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    {remediation.status === "approved" && (
                      <button
                        className="button button-primary"
                        disabled={busy}
                        onClick={() =>
                          runAction(
                            () => executeRemediation(currentIncident._id, remediation._id),
                            "Simulated recovery action recorded. No infrastructure was changed.",
                          )
                        }
                      >
                        Execute simulated recovery
                      </button>
                    )}
                    {remediation.status === "executed" && (
                      <div className="demo-actions">
                        <button
                          className="button button-primary"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => verifyRemediation(currentIncident._id, remediation._id, "healthy"),
                              "Health verification passed; the demo incident is resolved.",
                            )
                          }
                        >
                          Simulate healthy verification
                        </button>
                        <button
                          className="button button-secondary"
                          disabled={busy}
                          onClick={() =>
                            runAction(
                              () => verifyRemediation(currentIncident._id, remediation._id, "unhealthy"),
                              "Verification failed; the incident remains active and should be escalated.",
                            )
                          }
                        >
                          Simulate failed verification
                        </button>
                      </div>
                    )}
                    {remediation.status === "verification_failed" && (
                      <Notice>
                        Verification failed. The incident remains active; escalate to the service-owning team.
                      </Notice>
                    )}
                    {remediation.status === "verified" && (
                      <Notice tone="success">
                        Recovery was simulated, health verification passed, and the incident is resolved.
                      </Notice>
                    )}
                    {remediation.status === "rejected" && (
                      <Notice tone="info">
                        The simulated recommendation was rejected. No action was executed.
                      </Notice>
                    )}
                  </>
                ) : (
                  <>
                    <p>
                      OpsLens matches the incident title to a predefined recovery playbook.
                      Review the permissions and risk before deciding.
                    </p>
                    <button
                      className="button button-primary"
                      disabled={busy || !isActive}
                      onClick={() =>
                        runAction(
                          () => recommendRemediation(currentIncident._id),
                          "A matching recovery playbook was stored with the incident.",
                        )
                      }
                    >
                      Recommend remediation
                    </button>
                  </>
                )}
              </section>

              <aside className="demo-action-panel demo-history-panel">
                <p className="eyebrow">INCIDENT HISTORY</p>
                <h2>{currentIncident.title}</h2>
                <p className="demo-incident-meta">
                  {currentIncident.serviceId?.name ?? "Demo service"} · {currentIncident.status}
                </p>
                <ol className="demo-timeline">
                  {[...currentIncident.activity]
                    .sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt))
                    .map((event, index) => (
                      <li key={`${event.type}-${event.createdAt}-${index}`}>
                        <span className="demo-timeline-marker" />
                        <div>
                          <strong>{event.message}</strong>
                          <time dateTime={event.createdAt}>{eventTime(event.createdAt)}</time>
                        </div>
                      </li>
                    ))}
                </ol>
              </aside>
            </div>
          )}

          {incidents.length > 1 && (
            <section className="demo-history-list">
              <p className="eyebrow">PREVIOUS DEMO INCIDENTS</p>
              <div role="list">
                {incidents.map((incident) => (
                  <button
                    className={`demo-history-row${incident._id === currentIncident?._id ? " selected" : ""}`}
                    key={incident._id}
                    onClick={() => setSelectedIncidentId(incident._id)}
                  >
                    <span>{incident.title}</span>
                    <span>{incident.status}</span>
                    <span>{incident.occurrenceCount} {incident.occurrenceCount === 1 ? "occurrence" : "occurrences"}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
