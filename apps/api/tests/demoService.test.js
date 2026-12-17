import { afterEach, describe, expect, it, vi } from "vitest";
import { Incident } from "../src/models/Incident.js";
import { Service } from "../src/models/Service.js";
import { getDemoWorkspace } from "../src/services/demo.service.js";

afterEach(() => {
  vi.restoreAllMocks();
});

function queryResult(result) {
  const query = {
    populate: vi.fn(),
    sort: vi.fn().mockResolvedValue(result),
  };
  query.populate.mockReturnValue(query);
  return query;
}

describe("demo service impact summary", () => {
  it("distinguishes direct dependents from indirect potential impact", async () => {
    const services = [
      {
        _id: "database",
        name: "Demo Database",
        slug: "opslens-demo-database",
        healthStatus: "failed",
        dependencies: [],
      },
      {
        _id: "api",
        name: "Demo API",
        slug: "opslens-demo-api",
        healthStatus: "healthy",
        dependencies: [{ _id: "database" }],
      },
      {
        _id: "storefront",
        name: "Demo Storefront",
        slug: "opslens-demo-storefront",
        healthStatus: "healthy",
        dependencies: [{ _id: "api" }],
      },
    ].map((service) => ({ ...service, toObject: () => service }));

    vi.spyOn(Service, "find").mockReturnValue(queryResult(services));
    vi.spyOn(Incident, "find").mockReturnValue(queryResult([]));

    const workspace = await getDemoWorkspace();

    expect(workspace.services.map(({ slug, impactState, impactDepth }) => ({
      slug,
      impactState,
      impactDepth,
    }))).toEqual([
      {
        slug: "opslens-demo-database",
        impactState: "failed",
        impactDepth: null,
      },
      {
        slug: "opslens-demo-api",
        impactState: "direct",
        impactDepth: 1,
      },
      {
        slug: "opslens-demo-storefront",
        impactState: "potential",
        impactDepth: 2,
      },
    ]);
  });
});
