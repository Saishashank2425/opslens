import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App, { WorkspaceApp } from "../App.jsx";

describe("OpsLens product site", () => {
  it("renders product navigation, positioning and working demo links", () => {
    const markup = renderToStaticMarkup(React.createElement(App));

    expect(markup).toContain('aria-label="Main navigation"');
    expect(markup).toContain("OpsLens");
    expect(markup.replace(/<\/?em>/g, "")).toContain("Understand infrastructure failures before they spread.");
    expect(markup).toContain('href="/app?view=demo"');
    expect(markup).toContain("Detect");
    expect(markup).toContain("CLOUD EDGE");
    expect(markup).toContain("Simulate outage");
    expect(markup).toContain("/trace.png");
    expect(markup).toContain("/recovery.png");
    expect(markup).toContain("Simulate database failure");
    expect(markup).toContain("Add an illustrative repeat alert");
    expect(markup).toContain("1 active incident");
    expect(markup).toContain("3 alert occurrences");
    expect(markup).toContain("Execute");
    expect(markup).toContain("Operations managers");
  });
});

describe("OpsLens application workspace", () => {
  it("renders navigation and the initial dashboard state", () => {
    const markup = renderToStaticMarkup(React.createElement(WorkspaceApp));

    expect(markup).toContain('aria-label="Main navigation"');
    expect(markup).toContain("Incident command");
    expect(markup).toContain("Loading operations summary...");
  });
});
