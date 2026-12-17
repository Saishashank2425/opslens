const positions = {
  "opslens-demo-storefront": { x: 24, y: 101 },
  "opslens-demo-web": { x: 24, y: 226 },
  "opslens-demo-checkout": { x: 250, y: 87 },
  "opslens-demo-inventory": { x: 480, y: 25 },
  "opslens-demo-payments": { x: 480, y: 133 },
  "opslens-demo-api": { x: 480, y: 242 },
  "opslens-demo-database": { x: 708, y: 78 },
  "opslens-demo-cache": { x: 708, y: 206 },
};

function nodePosition(service) {
  return positions[service.slug] ?? { x: 24, y: 24 };
}

export default function DemoInfrastructureGraph({ services }) {
  const byId = new Map(services.map((service) => [String(service._id), service]));

  return (
    <div className="demo-graph-scroll">
      <svg
        className="demo-graph"
        viewBox="0 0 900 330"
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
            if (!source || !positions[source.slug] || !positions[service.slug]) return null;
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
                {service.name.replace("OpsLens Demo ", "")}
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
