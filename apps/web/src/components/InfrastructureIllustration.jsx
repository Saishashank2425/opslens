import { useId } from "react";

const nodes = [
  { x: 58, y: 196, title: "Storefront", subtitle: "web service", type: "server", impactDepth: 3 },
  { x: 255, y: 132, title: "Checkout API", subtitle: "application", type: "server", impactDepth: 2 },
  { x: 457, y: 72, title: "Payments", subtitle: "worker", type: "server", impactDepth: 1 },
  { x: 457, y: 229, title: "Inventory", subtitle: "service", type: "server", impactDepth: 1 },
  { x: 661, y: 146, title: "Primary DB", subtitle: "data store", type: "database", impactDepth: 0 },
];

function ServerNode({ node, failed }) {
  const isDatabase = node.type === "database";
  const state = failed
    ? node.impactDepth === 0
      ? "failed"
      : node.impactDepth === 1
        ? "direct"
        : "potential"
    : "healthy";

  return (
    <g className={`infra-node infra-node-${state}`} transform={`translate(${node.x} ${node.y})`}>
      <path className="infra-node-shadow" d="M0 12 70 -28l112 64-70 40Z" />
      <path className="infra-node-side" d="M112 36 182 0v67l-70 40Z" />
      <path className="infra-node-top" d="m0 12 70-40 112 64-70 40Z" />
      <path className="infra-node-front" d="M0 12 112 76v67L0 78Z" />
      {isDatabase ? (
        <g className="infra-device" transform="translate(48 25)">
          <ellipse cx="22" cy="0" rx="22" ry="9" />
          <path d="M0 0v30c0 5 10 9 22 9s22-4 22-9V0" />
          <path d="M0 14c0 5 10 9 22 9s22-4 22-9" />
        </g>
      ) : (
        <g className="infra-device" transform="translate(43 22)">
          <path d="m0 8 24-14 25 14-25 14Z" />
          <path d="M0 8v27l24 14V22M49 8v27L24 49" />
          <path d="m9 13 15-9 16 9M9 22l15 9 16-9" />
        </g>
      )}
      <circle className="infra-state-dot" cx="153" cy="-2" r="5" />
      <text className="infra-node-title" x="92" y="126" textAnchor="middle">{node.title}</text>
      <text className="infra-node-subtitle" x="92" y="141" textAnchor="middle">{node.subtitle}</text>
      <text className="infra-node-status" x="92" y="155" textAnchor="middle">
        {state === "direct" ? "DIRECT DEPENDENCY" : state === "potential" ? "POTENTIAL IMPACT" : state.toUpperCase()}
      </text>
    </g>
  );
}
export default function InfrastructureIllustration({ failed = false }) {
  const illustrationId = useId().replaceAll(":", "");
  const gridId = `${illustrationId}-grid`;
  const planeId = `${illustrationId}-plane`;
  return (
    <svg
      className={`infrastructure-illustration${failed ? " has-failure" : ""}`}
      viewBox="0 0 900 410"
      role="img"
      aria-labelledby={`${illustrationId}-title ${illustrationId}-description`}
    >
      <title id={`${illustrationId}-title`}>OpsLens service dependency map</title>
      <desc id={`${illustrationId}-description`}>
        A storefront depends on checkout, payments and inventory services, which depend on a primary database.
        {failed
          ? " The database is failed, Payments and Inventory are direct dependencies, and Checkout API and Storefront are potential downstream impact."
          : " All services are healthy."}
      </desc>
      <defs>
        <pattern id={gridId} width="36" height="22" patternTransform="skewY(-27)" patternUnits="userSpaceOnUse">
          <path d="M36 0H0V22" fill="none" stroke="currentColor" strokeOpacity=".09" />
        </pattern>
        <linearGradient id={planeId} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#172235" />
          <stop offset="1" stopColor="#0d1320" />
        </linearGradient>
      </defs>
      <path className="infra-floor" d="m30 284 407-235 427 246-412 106Z" fill={`url(#${planeId})`} />
      <path d="m30 284 407-235 427 246-412 106Z" fill={`url(#${gridId})`} />
      <g className="infra-cloud" transform="translate(319 18)" aria-hidden="true">
        <path d="M9 29h53c10 0 14-13 5-19-3-2-6-3-9-2C52-4 36-2 33 8 22 2 10 9 12 19 3 19 1 29 9 29Z" />
        <text x="35" y="42" textAnchor="middle">CLOUD EDGE</text>
      </g>
      <path className="infra-cloud-link" d="m353 62-25 46" />
      <g className="infra-connections" fill="none">
        <path d="m240 226 76-45" />
        <path d="m437 161 76-43" />
        <path d="m437 211 76 41" />
        <path d="m636 112 78 43" />
        <path d="m636 260 78-64" />
      </g>
      <g className="infra-signal" aria-hidden="true">
        <circle cx="275" cy="205" r="3" />
        <circle cx="475" cy="140" r="3" />
        <circle cx="475" cy="232" r="3" />
      </g>
      {nodes.map((node) => (
        <ServerNode
          key={node.title}
          node={node}
          failed={failed}
        />
      ))}
      <g className="infra-legend">
        {failed ? (
          <>
            <circle cx="677" cy="30" r="4" className="state-failed" />
            <text x="688" y="34">Failed</text>
            <circle cx="677" cy="46" r="4" className="state-direct" />
            <text x="688" y="50">Direct dependency</text>
            <circle cx="677" cy="62" r="4" className="state-potential" />
            <text x="688" y="66">Potential impact</text>
          </>
        ) : (
          <>
            <circle cx="673" cy="37" r="4" className="state-healthy" />
            <text x="684" y="41">Healthy</text>
            <circle cx="748" cy="37" r="4" className="state-potential" />
            <text x="759" y="41">Potential impact</text>
          </>
        )}
      </g>
    </svg>
  );
}
