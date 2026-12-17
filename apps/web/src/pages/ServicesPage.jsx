import { useEffect, useState } from "react";
import {
  createService,
  deleteService,
  getBlastRadius,
  listServices,
  updateService,
} from "../api/services.js";
import { EmptyState, LoadingState, Notice, PageHeader } from "../components/Feedback.jsx";
import Modal from "../components/Modal.jsx";

function ServiceEditor({ service, services, onClose, onSaved }) {
  const [values, setValues] = useState({
    name: service?.name ?? "",
    description: service?.description ?? "",
    team: service?.team ?? "",
    dependencies: (service?.dependencies ?? []).map((item) =>
      typeof item === "string" ? item : item._id,
    ),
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
      if (service) {
        await updateService(service._id, values);
      } else {
        await createService(values);
      }
      onSaved();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={service ? "Edit service" : "Register service"} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <Notice>{error}</Notice>
        <label>
          Service name
          <input
            autoFocus
            required
            maxLength={100}
            name="name"
            value={values.name}
            onChange={updateField}
            placeholder="Payments API"
          />
        </label>
        <label>
          Owning team
          <input
            maxLength={100}
            name="team"
            value={values.team}
            onChange={updateField}
            placeholder="Platform"
          />
        </label>
        <label>
          Description
          <textarea
            maxLength={500}
            name="description"
            rows={3}
            value={values.description}
            onChange={updateField}
            placeholder="What this service is responsible for"
          />
        </label>
        <label>
          Depends on
          <select
            multiple
            name="dependencies"
            value={values.dependencies}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                dependencies: Array.from(
                  event.target.selectedOptions,
                  (option) => option.value,
                ),
              }))
            }
          >
            {services
              .filter((candidate) => candidate._id !== service?._id)
              .map((candidate) => (
                <option key={candidate._id} value={candidate._id}>
                  {candidate.name}
                </option>
              ))}
          </select>
          <span className="field-hint">Use Ctrl or Command to select multiple services.</span>
        </label>
        <div className="form-actions">
          <button className="button button-secondary" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="button button-primary" type="submit" disabled={saving}>
            {saving ? "Saving..." : service ? "Save changes" : "Register service"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function BlastRadiusPanel({ service, onClose }) {
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getBlastRadius(service._id)
      .then((result) => {
        if (active) setImpact(result);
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
  }, [service._id]);

  return (
    <Modal title={`Impact analysis · ${service.name}`} onClose={onClose} wide>
      <div className="impact-panel">
        <p className="muted-copy">
          Services that depend directly or transitively on {service.name}.
        </p>
        {loading && <LoadingState label="Tracing service dependencies..." />}
        <Notice>{error}</Notice>
        {impact && (
          impact.affectedServices.length === 0 ? (
            <EmptyState title="No downstream services">
              This service has no registered dependents.
            </EmptyState>
          ) : (
            <div className="impact-list">
              {impact.affectedServices.map((affected) => (
                <div className="impact-row" key={affected.id}>
                  <span className="impact-depth">Depth {affected.depth}</span>
                  <strong>{affected.name}</strong>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </Modal>
  );
}

export default function ServicesPage({ refreshKey, onChanged }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editor, setEditor] = useState(undefined);
  const [search, setSearch] = useState("");
  const filtered = services.filter((service) =>
    [service.name, service.team, service.description].some((field) =>
      field?.toLowerCase().includes(search.trim().toLowerCase()),
    ),
  );
  const [impactService, setImpactService] = useState(null);

  async function loadServices() {
    setLoading(true);
    try {
      setServices(await listServices());
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadServices();
  }, [refreshKey]);

  async function remove(service) {
    if (!window.confirm(`Delete ${service.name}? Referenced services cannot be deleted.`)) {
      return;
    }
    try {
      await deleteService(service._id);
      await loadServices();
      onChanged();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saved() {
    setEditor(undefined);
    await loadServices();
    onChanged();
  }

  return (
    <>
      <PageHeader
        eyebrow="SERVICE CATALOG"
        title="Services"
        description="Register services and map the dependencies that shape incident impact."
        action={
          <button className="button button-primary" onClick={() => setEditor(null)}>
            <span aria-hidden="true">+</span> Register service
          </button>
        }
      />
      <Notice>{error}</Notice>
      {loading ? (
        <LoadingState label="Loading service catalog..." />
      ) : services.length === 0 ? (
        <EmptyState
          title="Start with your service map"
          action={
            <button className="button button-primary" onClick={() => setEditor(null)}>
              Register your first service
            </button>
          }
        >
          Add the systems your team operates, then connect their direct dependencies.
        </EmptyState>
      ) : (
        <section className="surface-card table-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">REGISTERED SYSTEMS</p>
              <h2>{filtered.length} services</h2>
            </div>
            <input type="search" className="catalog-search" aria-label="Search services or teams"
              placeholder="Search services or teams" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Team</th>
                  <th>Depends on</th>
                  <th className="actions-heading">Actions</th>
                </tr>
              </thead>
              <tbody>
                {!filtered.length && <tr><td colSpan={5}>No matches. Try a different service or team.</td></tr>}
                {filtered.map((service) => (
                  <tr key={service._id}>
                    <td>
                      <strong>{service.name}</strong>
                      <span className="table-subtext">{service.description || service.slug}</span>
                    </td>
                    <td>{service.team || <span className="muted-copy">Unassigned</span>}</td>
                    <td>
                      {service.dependencies.length > 0 ? (
                        <div className="tag-list">
                          {service.dependencies.map((dependency) => (
                            <span className="small-tag" key={dependency._id}>
                              {dependency.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="muted-copy">No dependencies</span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="button button-quiet" onClick={() => setImpactService(service)}>
                          Impact
                        </button>
                        <button className="button button-quiet" onClick={() => setEditor(service)}>
                          Edit
                        </button>
                        <button className="button button-danger-quiet" onClick={() => remove(service)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {editor !== undefined && (
        <ServiceEditor
          service={editor}
          services={services}
          onClose={() => setEditor(undefined)}
          onSaved={saved}
        />
      )}
      {impactService && (
        <BlastRadiusPanel
          service={impactService}
          onClose={() => setImpactService(null)}
        />
      )}
    </>
  );
}
