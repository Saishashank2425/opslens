import { useEffect, useState } from "react";
import {
  createIncident,
  listIncidents,
} from "../api/incidents.js";
import { listServices } from "../api/services.js";
import {
  EmptyState,
  LoadingState,
  Notice,
  PageHeader,
  SeverityPill,
  StatusPill,
} from "../components/Feedback.jsx";
import Modal from "../components/Modal.jsx";

function IncidentEditor({ services, onClose, onCreated, onGoServices }) {
  const [values, setValues] = useState({
    serviceId: services[0]?._id ?? "",
    title: "",
    description: "",
    severity: "medium",
    fingerprint: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = { ...values };
      if (!payload.fingerprint.trim()) delete payload.fingerprint;
      onCreated(await createIncident(payload));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title="Create incident" onClose={onClose}>
      {services.length === 0 ? (
        <div className="form-stack">
          <Notice tone="info">Register a service before creating an incident.</Notice>
          <div className="form-actions">
            <button className="button button-secondary" onClick={onClose}>Cancel</button>
            <button className="button button-primary" onClick={onGoServices}>Open services</button>
          </div>
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <Notice>{error}</Notice>
          <label>
            Affected service
            <select name="serviceId" value={values.serviceId} onChange={updateField} required>
              {services.map((service) => (
                <option key={service._id} value={service._id}>{service.name}</option>
              ))}
            </select>
          </label>
          <label>
            Incident title
            <input
              autoFocus
              required
              maxLength={200}
              name="title"
              value={values.title}
              onChange={updateField}
              placeholder="Elevated checkout latency"
            />
          </label>
          <label>
            Severity
            <select name="severity" value={values.severity} onChange={updateField}>
              {["low", "medium", "high", "critical"].map((severity) => (
                <option key={severity} value={severity}>{severity}</option>
              ))}
            </select>
          </label>
          <label>
            Description
            <textarea
              name="description"
              maxLength={5000}
              rows={3}
              value={values.description}
              onChange={updateField}
              placeholder="What are responders observing?"
            />
          </label>
          <label>
            Alert fingerprint <span className="optional-label">Optional</span>
            <input
              name="fingerprint"
              maxLength={256}
              value={values.fingerprint}
              onChange={updateField}
              placeholder="Leave blank to derive from title"
            />
            <span className="field-hint">Fingerprints consolidate repeated active alerts for this service.</span>
          </label>
          <div className="form-actions">
            <button className="button button-secondary" type="button" onClick={onClose}>
              Cancel
            </button>
            <button className="button button-primary" type="submit" disabled={saving}>
              {saving ? "Creating..." : "Create incident"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function displayDate(value) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export default function IncidentsPage({
  refreshKey,
  createSignal,
  onSelectIncident,
  onChanged,
  onGoServices,
}) {
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState({
    q: "",
    status: "",
    severity: "",
    serviceId: "",
    page: 1,
  });
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    if (createSignal > 0) setShowCreate(true);
  }, [createSignal]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      listServices(),
      listIncidents({ ...filters, limit: 20 }),
    ])
      .then(([serviceList, result]) => {
        if (!active) return;
        setServices(serviceList);
        setIncidents(result.data);
        setPagination(result.pagination);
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
  }, [filters, refreshKey]);

  function changeFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value, page: 1 }));
  }

  function search(event) {
    event.preventDefault();
    setFilters((current) => ({ ...current, q: searchText.trim(), page: 1 }));
  }

  function created(incident) {
    setShowCreate(false);
    setNotice(
      incident.isDuplicate
        ? `Duplicate alert consolidated into "${incident.title}".`
        : `Incident "${incident.title}" created.`,
    );
    setFilters((current) => ({ ...current, page: 1 }));
    onChanged();
  }

  return (
    <>
      <PageHeader
        eyebrow="INCIDENT RESPONSE"
        title="Incidents"
        description="Triage alerts, consolidate repeats, and follow incidents through resolution."
        action={
          <button className="button button-primary" onClick={() => setShowCreate(true)}>
            <span aria-hidden="true">+</span> Create incident
          </button>
        }
      />
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}

      <section className="surface-card filter-card">
        <form className="filter-form" onSubmit={search}>
          <label className="search-field">
            <span>Search incidents</span>
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              maxLength={100}
              placeholder="Search title or description"
            />
          </label>
          <label>
            Status
            <select name="status" value={filters.status} onChange={changeFilter}>
              <option value="">All statuses</option>
              {["open", "investigating", "resolved"].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label>
            Severity
            <select name="severity" value={filters.severity} onChange={changeFilter}>
              <option value="">All severities</option>
              {["critical", "high", "medium", "low"].map((severity) => (
                <option key={severity} value={severity}>{severity}</option>
              ))}
            </select>
          </label>
          <label>
            Service
            <select name="serviceId" value={filters.serviceId} onChange={changeFilter}>
              <option value="">All services</option>
              {services.map((service) => (
                <option key={service._id} value={service._id}>{service.name}</option>
              ))}
            </select>
          </label>
          <button className="button button-secondary" type="submit">Search</button>
        </form>
      </section>

      {loading ? (
        <LoadingState label="Loading incidents..." />
      ) : incidents.length === 0 ? (
        <EmptyState
          title={filters.q || filters.status || filters.severity ? "No matching incidents" : "No incidents yet"}
          action={
            <button className="button button-primary" onClick={() => setShowCreate(true)}>
              Create incident
            </button>
          }
        >
          Adjust the filters or create an incident to begin tracking response.
        </EmptyState>
      ) : (
        <section className="surface-card table-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">TRACKER</p>
              <h2>{pagination.total} incidents</h2>
            </div>
            <span className="range-label">
              Page {pagination.page} of {Math.max(1, pagination.totalPages)}
            </span>
          </div>
          <div className="incident-list">
            {incidents.map((incident) => (
              <button
                className="incident-row"
                key={incident._id}
                onClick={() => onSelectIncident(incident._id)}
              >
                <span className={`incident-severity-line line-${incident.severity}`} />
                <span className="incident-row-title">
                  <strong>{incident.title}</strong>
                  <span>{incident.serviceId?.name ?? "Unknown service"} · {displayDate(incident.createdAt)}</span>
                </span>
                <span className="incident-occurrences">
                  <strong>{incident.occurrenceCount}</strong>
                  <span>occurrences</span>
                </span>
                <span className="incident-row-tags">
                  <SeverityPill severity={incident.severity} />
                  <StatusPill status={incident.status} />
                </span>
                <span className="incident-arrow" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
          <div className="pagination">
            <button
              className="button button-secondary"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
            >
              Previous
            </button>
            <span>Showing {incidents.length} of {pagination.total}</span>
            <button
              className="button button-secondary"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
            >
              Next
            </button>
          </div>
        </section>
      )}

      {showCreate && (
        <IncidentEditor
          services={services}
          onClose={() => setShowCreate(false)}
          onCreated={created}
          onGoServices={onGoServices}
        />
      )}
    </>
  );
}
