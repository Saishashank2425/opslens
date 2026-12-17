import { useEffect, useState } from "react";
import {
  deleteIncident,
  explainIncident,
  getIncident,
  getIncidentTimeline,
  updateIncident,
} from "../api/incidents.js";
import {
  EmptyState,
  LoadingState,
  Notice,
  PageHeader,
  SeverityPill,
  StatusPill,
} from "../components/Feedback.jsx";

function timestamp(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function changeLabel(changes) {
  if (!changes) return null;
  return Object.entries(changes).map(([field, change]) => (
    <span className="change-chip" key={field}>
      {field}: {String(change.from || "—")} → {String(change.to || "—")}
    </span>
  ));
}

export default function IncidentDetailPage({ id, onBack, onChanged }) {
  const [incident, setIncident] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [values, setValues] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [assistant, setAssistant] = useState(null);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState("");

  async function loadIncident() {
    setLoading(true);
    try {
      const [current, events] = await Promise.all([
        getIncident(id),
        getIncidentTimeline(id),
      ]);
      setIncident(current);
      setTimeline(events);
      setValues({
        title: current.title,
        description: current.description ?? "",
        severity: current.severity,
        status: current.status,
        rootCause: current.rootCause ?? "",
        resolutionNotes: current.resolutionNotes ?? "",
      });
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setAssistant(null);
    setAssistantError("");
    loadIncident();
  }, [id]);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await updateIncident(id, values);
      setNotice("Incident changes saved.");
      await loadIncident();
      onChanged();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm("Permanently delete this incident and its timeline?")) return;
    try {
      await deleteIncident(id);
      onChanged();
      onBack();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function explain() {
    setAssistantLoading(true);
    setAssistantError("");
    try {
      setAssistant(await explainIncident(id));
    } catch (requestError) {
      setAssistantError(requestError.message);
    } finally {
      setAssistantLoading(false);
    }
  }

  if (loading) return <LoadingState label="Loading incident details..." />;
  if (!incident || !values) {
    return (
      <>
        <button className="button button-quiet back-button" onClick={onBack}>← Back to incidents</button>
        <Notice>{error}</Notice>
        <EmptyState title="Incident unavailable">
          This incident could not be loaded. It may have been deleted or the API is unavailable.
        </EmptyState>
      </>
    );
  }

  const serviceName = incident.serviceId?.name ?? "Unknown service";
  const statusOptions = incident.status === "open"
    ? ["open", "investigating", "resolved"]
    : incident.status === "investigating"
      ? ["investigating", "resolved"]
      : ["resolved"];

  return (
    <>
      <button className="button button-quiet back-button" onClick={onBack}>← Back to incidents</button>
      <PageHeader
        eyebrow={`${serviceName.toUpperCase()} · FIRST SEEN ${timestamp(incident.firstSeenAt)}`}
        title={incident.title}
        description={incident.description || "No incident description provided."}
        action={
          <div className="detail-header-actions">
            <SeverityPill severity={incident.severity} />
            <StatusPill status={incident.status} />
            <button className="button button-danger-quiet" onClick={remove}>Delete</button>
          </div>
        }
      />
      {error && <Notice>{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}
      <section className="surface-card incident-assistant" aria-labelledby="assistant-title">
        <div className="assistant-heading">
          <div>
            <p className="eyebrow">INCIDENT ASSISTANT</p>
            <h2 id="assistant-title">Explain this incident</h2>
          </div>
          <button
            className="button button-primary"
            type="button"
            onClick={explain}
            disabled={assistantLoading}
          >
            {assistantLoading ? "Analyzing..." : "Explain incident"}
          </button>
        </div>
        <p className="assistant-disclosure">
          Read-only guidance from incident and dependency data. If Gemini is configured, this context is sent to Google; otherwise, OpsLens uses a local rule-based explanation. Causes are hypotheses, not confirmed root causes.
        </p>
        {assistantError && <Notice>{assistantError}</Notice>}
        {assistant && (
          <div className="assistant-result" aria-live="polite">
            <p className="assistant-source">
              {assistant.source === "gemini" ? "Gemini analysis" : "Rule-based fallback"}
            </p>
            <div className="assistant-summary">
              <section>
                <h3>What happened</h3>
                <p>{assistant.analysis.explanation}</p>
              </section>
              <section>
                <h3>Potential impact</h3>
                <p>{assistant.analysis.businessImpact}</p>
              </section>
            </div>
            <div className="assistant-columns">
              <section>
                <h3>Possible causes · hypotheses</h3>
                <ul>{assistant.analysis.causeHypotheses.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
              </section>
              <section>
                <h3>Prioritized investigation</h3>
                <ol>{assistant.analysis.investigationSteps.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ol>
              </section>
              <section>
                <h3>Recommended recovery</h3>
                <ul>{assistant.analysis.recommendedActions.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
              </section>
            </div>
          </div>
        )}
      </section>
      <div className="detail-grid">
        <section className="surface-card detail-main">
          <div className="section-heading">
            <div>
              <p className="eyebrow">RESPONSE RECORD</p>
              <h2>Incident details</h2>
            </div>
            <span className="occurrence-counter">
              <strong>{incident.occurrenceCount}</strong> alert occurrences
            </span>
          </div>
          <form className="form-stack detail-form" onSubmit={save}>
            <label>
              Title
              <input
                required
                maxLength={200}
                name="title"
                value={values.title}
                onChange={updateField}
              />
            </label>
            <label>
              Description
              <textarea
                maxLength={5000}
                name="description"
                rows={3}
                value={values.description}
                onChange={updateField}
              />
            </label>
            <div className="form-row">
              <label>
                Severity
                <select name="severity" value={values.severity} onChange={updateField}>
                  {["low", "medium", "high", "critical"].map((severity) => (
                    <option key={severity} value={severity}>{severity}</option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select name="status" value={values.status} onChange={updateField}>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Root cause
              <textarea
                maxLength={5000}
                name="rootCause"
                rows={3}
                value={values.rootCause}
                onChange={updateField}
                placeholder="What caused this incident?"
              />
            </label>
            <label>
              Resolution notes
              {values.status === "resolved" && incident.status !== "resolved" && (
                <span className="required-note">Required to resolve</span>
              )}
              <textarea
                maxLength={5000}
                name="resolutionNotes"
                rows={3}
                value={values.resolutionNotes}
                onChange={updateField}
                placeholder="What was done to restore service?"
              />
            </label>
            {values.status === "resolved" &&
              incident.status !== "resolved" &&
              !values.resolutionNotes.trim() && (
                <Notice tone="info">Add resolution notes before marking this incident resolved.</Notice>
              )}
            <div className="form-actions">
              <button className="button button-primary" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>

        <aside className="surface-card timeline-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">AUDIT TRAIL</p>
              <h2>Activity timeline</h2>
            </div>
          </div>
          {timeline.length === 0 ? (
            <EmptyState title="No activity recorded" />
          ) : (
            <ol className="timeline">
              {timeline.map((event, index) => (
                <li className="timeline-event" key={`${event.type}-${event.createdAt}-${index}`}>
                  <span className="timeline-marker" />
                  <div className="timeline-copy">
                    <strong>{event.message}</strong>
                    <time dateTime={event.createdAt}>{timestamp(event.createdAt)}</time>
                    {event.changes && (
                      <div className="change-list">{changeLabel(event.changes)}</div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
          <div className="timeline-metadata">
            <div><span>First seen</span><strong>{timestamp(incident.firstSeenAt)}</strong></div>
            <div><span>Last seen</span><strong>{timestamp(incident.lastSeenAt)}</strong></div>
            {incident.resolvedAt && (
              <div><span>Resolved</span><strong>{timestamp(incident.resolvedAt)}</strong></div>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
