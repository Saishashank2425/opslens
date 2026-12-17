export default function DemoInfrastructureGraph({ services }) {
  const byId = new Map(services.map((service) => [String(service._id), service]));

  const positions = new Map();
  const rows = [];
  // Place each dependency one column beyond its deepest consumer.
  function place(service, depth, path) {
    const id = String(service._id);
    if (path.has(id) || positions.get(id)?.depth >= depth) return;
    positions.set(id, { depth });
    for (const ref of service.dependencies ?? []) {
      const dependency = byId.get(String(ref._id ?? ref));
      if (dependency) place(dependency, depth + 1, new Set([...path, id]));
    }
  }
  services.forEach((service) => place(service, 0, new Set()));
  for (const point of positions.values()) {
    const row = rows[point.depth] ?? 0;
    point.x = 16 + point.depth * 222;
    point.y = 18 + row * 92;
    rows[point.depth] = row + 1;
  }
  const width = Math.max(1, rows.length) * 222;
  const height = Math.max(1, ...rows) * 92 + 10;
  const nodePosition = (service) => positions.get(String(service._id));

  return (
    <div className="demo-graph-scroll">
      <svg
        className="demo-graph"
        viewBox={`0 0 ${width} ${height}`} style={{ minWidth: width }}
        role="img"
        aria-labelledby="demo-graph-title demo-graph-description"
      >
        <title id="demo-graph-title">Simulated e-commerce service dependencies</title>
        <desc id="demo-graph-description">
          Failed services are red. Direct dependencies are orange; indirect services are marked as potential impact.
          Arrows point from dependencies toward the services that rely on them.
        </desc>
        <defs>
          <marker
            id="dependency-arrow"
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="m0 0 8 4-8 4Z" fill="#9ba8b9" />
          </marker>
        </defs>
        {services.flatMap((service) =>
          (service.dependencies ?? []).map((dependency) => {
            const source = byId.get(String(dependency._id ?? dependency));
            if (!source) return null;
            const from = nodePosition(source);
            const to = nodePosition(service);
            return (
              <path
                className="demo-edge"
                d={`M${from.x} ${from.y + 31} C${from.x - 55} ${from.y + 31}, ${to.x + 185} ${to.y + 31}, ${to.x + 170} ${to.y + 31}`}
                key={`${source._id}-${service._id}`}
                markerEnd="url(#dependency-arrow)"
              />
            );
          }),
        )}
        {services.map((service) => {
          const point = nodePosition(service);
          const state = service.impactState ?? service.healthStatus ?? "healthy";
          const stateLabel = {
            direct: "DIRECT DEPENDENCY",
            potential: "POTENTIAL IMPACT",
            failed: "FAILED",
            unknown: "UNKNOWN",
            healthy: "HEALTHY",
          }[state] ?? state.toUpperCase();
          return (
            <g
              className={`demo-node demo-node-${state}`}
              key={service._id}
              transform={`translate(${point.x} ${point.y})`}
            >
              <rect width="170" height="62" rx="3" />
              <circle cx="15" cy="19" r="4" />
              <text className="demo-node-title" x="28" y="22">
                {service.name.replace("OpsLens Demo ", "").slice(0, 22)}
              </text>
              <text className="demo-node-state" x="28" y="43">
                {stateLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
