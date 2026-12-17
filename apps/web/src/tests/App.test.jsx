import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "../App.jsx";

describe("OpsLens application shell", () => {
  it("renders navigation and the initial dashboard state", () => {
    const markup = renderToStaticMarkup(React.createElement(App));

    expect(markup).toContain('aria-label="Main navigation"');
    expect(markup).toContain("OpsLens");
    expect(markup).toContain("Incident command");
    expect(markup).toContain("Loading operations summary...");
  });
});
