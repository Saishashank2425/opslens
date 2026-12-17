import { beforeEach, describe, expect, it, vi } from "vitest";

const { serviceFind, serviceFindOneAndUpdate } = vi.hoisted(() => ({
  serviceFind: vi.fn(),
  serviceFindOneAndUpdate: vi.fn(),
}));

const { incidentExists, incidentUpdateMany } = vi.hoisted(() => ({
  incidentExists: vi.fn(),
  incidentUpdateMany: vi.fn(),
}));

vi.mock("../src/models/Incident.js", () => ({
  Incident: {
    exists: incidentExists,
    updateMany: incidentUpdateMany,
  },
}));

vi.mock("../src/models/Service.js", () => ({
  Service: {
    find: serviceFind,
    findOneAndUpdate: serviceFindOneAndUpdate,
    updateMany: vi.fn().mockResolvedValue({ modifiedCount: 0 }),
  },
}));

import { seedDemo } from "../src/services/demoSeed.js";

describe("demo seed", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    serviceFind.mockReturnValue({
      select: () => ({ lean: async () => [] }),
    });
    incidentExists.mockResolvedValue(null);
    serviceFindOneAndUpdate.mockImplementation(async ({ slug }) => ({
      _id: `id:${slug}`,
    }));
  });

  it("initializes dependencies only when inserting demo services", async () => {
    const services = await seedDemo();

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
    expect(serviceUpdates.get("opslens-demo-checkout").$setOnInsert.dependencies)
      .toEqual([
        "id:opslens-demo-api",
        "id:opslens-demo-inventory",
        "id:opslens-demo-payments",
      ]);
    expect([...serviceUpdates.values()].every((update) => update.$set.isDemo))
      .toBe(true);
    expect(
      serviceFindOneAndUpdate.mock.calls.every(
        ([filter]) => filter.isDemo === true,
      ),
    ).toBe(true);
    expect(incidentUpdateMany).not.toHaveBeenCalled();
    expect(services).toHaveLength(8);
  });

  it("does not claim an existing operational service with a reserved demo slug", async () => {
    serviceFind.mockReturnValue({
      select: () => ({
        lean: async () => [
          { slug: "opslens-demo-database", isDemo: false, _id: "service-id" },
        ],
      }),
    });

    await expect(seedDemo()).rejects.toMatchObject({
      status: 409,
      code: "DEMO_SLUG_CONFLICT",
    });
    expect(serviceFindOneAndUpdate).not.toHaveBeenCalled();
  });

  it("does not reclassify a non-demo incident attached to a demo service", async () => {
    serviceFind.mockReturnValue({
      select: () => ({
        lean: async () => [
          { slug: "opslens-demo-database", isDemo: true, _id: "demo-id" },
        ],
      }),
    });
    incidentExists.mockResolvedValue({ _id: "incident-id" });

    await expect(seedDemo()).rejects.toMatchObject({
      status: 409,
      code: "DEMO_INCIDENT_CONFLICT",
    });
    expect(incidentUpdateMany).not.toHaveBeenCalled();
    expect(serviceFindOneAndUpdate).not.toHaveBeenCalled();
  });
});
