import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import IncidentDetailPage from "../pages/IncidentDetailPage.jsx";
import IncidentsPage from "../pages/IncidentsPage.jsx";

describe("incident page loading states", () => {
  it("shows loading feedback while the incident list is being fetched", () => {
    const markup = renderToStaticMarkup(
      React.createElement(IncidentsPage, {
        refreshKey: 0,
        createSignal: 0,
        onSelectIncident: () => {},
        onChanged: () => {},
        onGoServices: () => {},
      }),
    );

    expect(markup).toContain("Loading incidents...");
  });

  it("shows loading feedback while incident details are being fetched", () => {
    const markup = renderToStaticMarkup(
      React.createElement(IncidentDetailPage, {
        id: "incident-id",
        onBack: () => {},
        onChanged: () => {},
      }),
    );

    expect(markup).toContain("Loading incident details...");
  });
});
