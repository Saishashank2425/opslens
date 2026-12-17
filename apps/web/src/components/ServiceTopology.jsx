import { useEffect, useId, useMemo, useState } from "react";
import { getBlastRadius } from "../api/services.js";

const nodeWidth = 176;
const nodeHeight = 62;
const horizontalGap = 88;
const verticalGap = 34;
const padding = 24;

function dependencyId(dependency) {
  return String(dependency?._id ?? dependency);
}

function layoutServices(services) {
  const serviceIds = new Set(services.map((service) => String(service._id)));
  const levels = new Map(services.map((service) => [String(service._id), 0]));

  for (let pass = 0; pass < services.length; pass += 1) {
    let changed = false;
    for (const service of services) {
      const dependencies = (service.dependencies ?? [])
        .map(dependencyId)
        .filter((id) => serviceIds.has(id));
      const nextLevel = dependencies.length
        ? Math.min(
            services.length - 1,
            Math.max(...dependencies.map((id) => levels.get(id) + 1)),
          )
        : 0;
      const id = String(service._id);
      if (nextLevel > levels.get(id)) {
        levels.set(id, nextLevel);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const columnCount = Math.max(0, ...levels.values()) + 1;
  const columns = Array.from({ length: columnCount }, () => []);
  for (const service of services) {
    columns[levels.get(String(service._id))].push(service);
  }
  columns.forEach((column) =>
    column.sort((left, right) => left.name.localeCompare(right.name)),
  );

  const rowCount = Math.max(1, ...columns.map((column) => column.length));
  const height =
    padding * 2 + rowCount * nodeHeight + (rowCount - 1) * verticalGap;
  const width =
    padding * 2 + columnCount * nodeWidth + (columnCount - 1) * horizontalGap;
  const positions = new Map();

  columns.forEach((column, columnIndex) => {
    const columnHeight =
      column.length * nodeHeight + (column.length - 1) * verticalGap;
    const top = (height - columnHeight) / 2;
    column.forEach((service, rowIndex) => {
      positions.set(String(service._id), {
        x: padding + columnIndex * (nodeWidth + horizontalGap),
        y: top + rowIndex * (nodeHeight + verticalGap),
      });
    });
  });

  return { height, width, positions };
}

function serviceName(name) {
  return name.length > 23 ? `${name.slice(0, 21)}…` : name;
}

export default function ServiceTopology({ services, onOpenServices }) {
  const [selectedService, setSelectedService] = useState(null);
  const [impact, setImpact] = useState(null);
  const [impactLoading, setImpactLoading] = useState(false);
  const [impactError, setImpactError] = useState("");
  const graphId = useId().replaceAll(":", "");
  const titleId = `${graphId}-title`;
  const descriptionId = `${graphId}-description`;
  const arrowId = `${graphId}-arrow`;
  const layout = useMemo(() => layoutServices(services), [services]);
  const servicesById = useMemo(
    () => new Map(services.map((service) => [String(service._id), service])),
    [services],
  );

  useEffect(() => {
    if (!selectedService) return undefined;

    let active = true;
    setImpact(null);
    setImpactError("");
    setImpactLoading(true);
    getBlastRadius(selectedService._id)
      .then((result) => {
        if (active) setImpact(result);
      })
      .catch((error) => {
        if (active) setImpactError(error.message);
      })
      .finally(() => {
        if (active) setImpactLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedService]);

  function activateNode(service) {
    setSelectedService(service);
  }

  function handleNodeKeyDown(event, service) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activateNode(service);
    }
  }

  if (services.length === 0) {
    return (
      <section className="surface-card topology-card" aria-labelledby={titleId}>
        <div className="section-heading">
          <div>
            <p className="eyebrow">INFRASTRUCTURE OVERVIEW</p>
            <h2 id={titleId}>Service dependency map</h2>
          </div>
        </div>
        <p className="topology-empty">
          Register services and their dependencies to build an operational map.
        </p>
        <button className="button button-quiet" onClick={onOpenServices}>
          Open service catalog
        </button>
      </section>
    );
  }

  return (
    <section className="surface-card topology-card" aria-labelledby={titleId}>
      <div className="section-heading">
        <div>
          <p className="eyebrow">INFRASTRUCTURE OVERVIEW</p>
          <h2 id={titleId}>Service dependency map</h2>
        </div>
        <div className="topology-legend">
          <span><i className="topology-state-unknown" />Not monitored</span>
          <span>{services.length} registered services</span>
        </div>
      </div>
      <div className="topology-scroll">
        <svg
          className="service-topology"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="group"
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
        >
          <desc id={descriptionId}>
            Arrows point from each dependency to the service that relies on it. Select a service to inspect its potential blast radius.
          </desc>
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="m0 0 8 4-8 4Z" />
            </marker>
          </defs>
          {services.flatMap((service) =>
            (service.dependencies ?? []).map((dependency) => {
              const sourceId = dependencyId(dependency);
              const source = servicesById.get(sourceId);
              const from = layout.positions.get(sourceId);
              const to = layout.positions.get(String(service._id));
              if (!source || !from || !to) return null;
              const startX = from.x + nodeWidth;
              const endX = to.x;
              const controlX = (startX + endX) / 2;
              return (
                <path
                  className="topology-edge"
                  d={`M${startX} ${from.y + nodeHeight / 2} C${controlX} ${from.y + nodeHeight / 2}, ${controlX} ${to.y + nodeHeight / 2}, ${endX} ${to.y + nodeHeight / 2}`}
                  key={`${sourceId}-${service._id}`}
                  markerEnd={`url(#${arrowId})`}
                />
              );
            }),
          )}
          {services.map((service) => {
            const point = layout.positions.get(String(service._id));
            const status = service.healthStatus ?? "unknown";
            return (
              <g
                className={`topology-node topology-node-${status}${selectedService?._id === service._id ? " topology-node-selected" : ""}`}
                key={service._id}
                transform={`translate(${point.x} ${point.y})`}
                role="button"
                tabIndex={0}
                aria-label={`Inspect impact for ${service.name}; health ${status}`}
                aria-pressed={selectedService?._id === service._id}
                onClick={() => activateNode(service)}
                onKeyDown={(event) => handleNodeKeyDown(event, service)}
              >
                <rect width={nodeWidth} height={nodeHeight} rx="3" />
                <circle cx="15" cy="18" r="4" />
                <text className="topology-node-name" x="27" y="21">
                  {serviceName(service.name)}
                </text>
                <text className="topology-node-status" x="27" y="42">
                  {status.replaceAll("_", " ").toUpperCase()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="topology-note">
        Registered services have no live health integration; unknown is shown instead of assumed healthy.
      </p>
      {selectedService && (
        <div className="topology-impact" aria-live="polite">
          <strong>Potential impact from {selectedService.name}</strong>
          {impactLoading && <span>Tracing dependencies…</span>}
          {impactError && <span role="alert">{impactError}</span>}
          {impact && (
            impact.affectedServices.length === 0 ? (
              <span>No registered downstream services.</span>
            ) : (
              <ul>
                {impact.affectedServices.map((affected) => (
                  <li key={affected.id}>
                    <span>Depth {affected.depth}</span>
                    <strong>{affected.name}</strong>
                  </li>
                ))}
              </ul>
            )
          )}
        </div>
      )}
    </section>
  );
}
