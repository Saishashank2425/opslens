import { beforeEach, describe, expect, it, vi } from "vitest";

const { incidentExists, incidentUpdateOne, serviceFindOneAndUpdate } =
  vi.hoisted(() => ({
    incidentExists: vi.fn(),
    incidentUpdateOne: vi.fn(),
    serviceFindOneAndUpdate: vi.fn(),
  }));

vi.mock("../src/models/Incident.js", () => ({
  Incident: {
    exists: incidentExists,
    updateOne: incidentUpdateOne,
  },
}));

vi.mock("../src/models/Service.js", () => ({
  Service: {
    findOneAndUpdate: serviceFindOneAndUpdate,
  },
}));

import { seedDemo } from "../src/services/demoSeed.js";

describe("demo seed", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    serviceFindOneAndUpdate.mockImplementation(async ({ slug }) => ({
      _id: `id:${slug}`,
    }));
    incidentExists.mockResolvedValue(true);
  });

  it("initializes dependencies only when inserting demo services", async () => {
    await seedDemo();

    const serviceUpdates = new Map(
      serviceFindOneAndUpdate.mock.calls.map(([filter, update]) => [
        filter.slug,
        update,
      ]),
    );

    expect(serviceUpdates.get("opslens-demo-database").$setOnInsert.dependencies)
      .toEqual([]);
    expect(serviceUpdates.get("opslens-demo-api").$setOnInsert.dependencies)
      .toEqual(["id:opslens-demo-database"]);
    expect(serviceUpdates.get("opslens-demo-web").$setOnInsert.dependencies)
      .toEqual(["id:opslens-demo-api"]);
    expect([...serviceUpdates.values()].every((update) => !update.$set))
      .toBe(true);
    expect(incidentUpdateOne).not.toHaveBeenCalled();
  });
});
