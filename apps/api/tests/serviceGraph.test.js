import { describe, expect, it } from "vitest";
import {
  getAffectedServices,
  introducesDependencyCycle,
} from "../src/services/serviceGraph.js";

describe("service dependency graph", () => {
  it("returns unique transitive dependents at their shortest BFS depth", () => {
    const services = [
      { _id: "api", name: "API", dependencies: ["database"] },
      { _id: "worker", name: "Worker", dependencies: ["api"] },
      { _id: "dashboard", name: "Dashboard", dependencies: ["database", "api"] },
    ];

    expect(getAffectedServices("database", services)).toEqual([
      { id: "api", name: "API", depth: 1 },
      { id: "dashboard", name: "Dashboard", depth: 1 },
      { id: "worker", name: "Worker", depth: 2 },
    ]);
  });

  it("does not loop when traversing a corrupted cyclic graph", () => {
    const services = [
      { _id: "api", name: "API", dependencies: ["database"] },
      { _id: "database", name: "Database", dependencies: ["api"] },
    ];

    expect(getAffectedServices("database", services)).toEqual([
      { id: "api", name: "API", depth: 1 },
    ]);
  });

  it("detects an edit that would create a cycle", () => {
    const services = [
      { _id: "api", dependencies: ["database"] },
      { _id: "database", dependencies: [] },
    ];

    expect(introducesDependencyCycle("database", ["api"], services)).toBe(true);
    expect(introducesDependencyCycle("database", [], services)).toBe(false);
  });
});
