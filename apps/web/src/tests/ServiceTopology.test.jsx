import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ServiceTopology from "../components/ServiceTopology.jsx";

describe("operational service topology", () => {
  it("renders registered dependencies and unknown monitoring state accessibly", () => {
    const markup = renderToStaticMarkup(
      React.createElement(ServiceTopology, {
        services: [
          {
            _id: "database",
            name: "Primary database",
            healthStatus: "unknown",
            dependencies: [],
          },
          {
            _id: "api",
            name: "Checkout API",
            healthStatus: "unknown",
            dependencies: [{ _id: "database", name: "Primary database" }],
          },
        ],
        onOpenServices: () => {},
      }),
    );

    expect(markup).toContain("Primary database");
    expect(markup).toContain("Checkout API");
    expect(markup).toContain("UNKNOWN");
    expect(markup).toContain('role="button"');
    expect(markup).toContain("marker-end=");
    expect(markup).toContain("unknown is shown instead of assumed healthy");
  });
});
