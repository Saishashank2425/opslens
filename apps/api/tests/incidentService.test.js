import { Incident } from "../src/models/Incident.js";
import { Service } from "../src/models/Service.js";
import {
  createIncident,
  updateIncident,
} from "../src/services/incident.service.js";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
});

function installIncidentStore() {
  const activeByKey = new Map();
  const records = [];
  vi.spyOn(Service, "findOne").mockReturnValue({
    select: vi.fn().mockResolvedValue({ _id: "service-a" }),
  });
  vi.spyOn(Incident, "findOneAndUpdate").mockImplementation(
    async (filter, update) => {
      const key = `${filter.serviceId}:${filter.fingerprint}`;
      const incident = activeByKey.get(key);
      if (!incident || !filter.status.$in.includes(incident.status)) {
        return null;
      }
      incident.occurrenceCount += update.$inc.occurrenceCount;
      incident.lastSeenAt = update.$set.lastSeenAt;
      incident.activity.push(update.$push.activity);
      return incident;
    },
  );
  vi.spyOn(Incident, "create").mockImplementation(async ([input]) => {
    const key = `${input.serviceId}:${input.fingerprint}`;
    if (activeByKey.has(key)) {
      throw Object.assign(new Error("duplicate active fingerprint"), {
        code: 11000,
      });
    }
    const incident = {
      ...input,
      status: "open",
      activity: [...input.activity],
    };
    records.push(incident);
    activeByKey.set(key, incident);
    return [incident];
  });
  return { activeByKey, records };
}

describe("createIncident alert consolidation", () => {
  it("uses a service-scoped unique index limited to active incidents", () => {
    const index = Incident.schema.indexes().find(
      ([keys, options]) =>
        keys.serviceId === 1 && keys.fingerprint === 1 && options.unique,
    );

    expect(index[1].partialFilterExpression.status.$in).toEqual([
      "open",
      "investigating",
    ]);
  });

  it("consolidates concurrent duplicate submissions atomically", async () => {
    const { records } = installIncidentStore();
    const input = {
      serviceId: "service-a",
      title: "API timeout",
      severity: "high",
      fingerprint: "timeout-1",
    };

    const results = await Promise.all([
      createIncident(input),
      createIncident(input),
    ]);

    expect(records).toHaveLength(1);
    expect(results.filter((result) => result.isDuplicate)).toHaveLength(1);
    expect(records[0].occurrenceCount).toBe(2);
    expect(records[0].activity.map((event) => event.type)).toEqual([
      "incident.created",
      "alert.duplicate",
    ]);
  });

  it("creates a fresh incident for recurrence after resolution", async () => {
    const { activeByKey, records } = installIncidentStore();
    const input = {
      serviceId: "service-a",
      title: "API timeout",
      severity: "high",
      fingerprint: "timeout-1",
    };

    const original = await createIncident(input);
    original.incident.status = "resolved";
    activeByKey.clear();
    const recurrence = await createIncident(input);

    expect(recurrence.isDuplicate).toBe(false);
    expect(records).toHaveLength(2);
    expect(records[1].occurrenceCount).toBe(1);
  });

  it("scopes the same external fingerprint to each service", async () => {
    const { records } = installIncidentStore();
    vi.spyOn(Service, "findOne").mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: "service-b" }),
    });
    const input = {
      serviceId: "service-a",
      title: "API timeout",
      severity: "high",
      fingerprint: "same-signature",
    };
    await createIncident(input);
    await createIncident({ ...input, serviceId: "service-b" });

    expect(records).toHaveLength(2);
  });

  it("does not allow normal incident creation against demo services", async () => {
    installIncidentStore();
    Service.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });

    await expect(
      createIncident({
        serviceId: "demo-service",
        title: "API timeout",
        severity: "high",
      }),
    ).rejects.toMatchObject({ status: 404, code: "SERVICE_NOT_FOUND" });

    expect(Service.findOne).toHaveBeenCalledWith({
      _id: "demo-service",
      isDemo: { $ne: true },
    });
    expect(Incident.create).not.toHaveBeenCalled();
  });

  it("creates and deduplicates incidents in the explicit demo scope", async () => {
    const { records } = installIncidentStore();
    Service.findOne.mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: "demo-service" }),
    });
    const input = {
      serviceId: "demo-service",
      title: "Database unavailable",
      severity: "critical",
      fingerprint: "demo-database-down",
    };

    await createIncident(input, { isDemo: true });

    expect(records[0].isDemo).toBe(true);
    expect(Incident.findOneAndUpdate.mock.calls[0][0]).toMatchObject({
      serviceId: "demo-service",
      fingerprint: "demo-database-down",
      isDemo: true,
    });
  });
});

describe("updateIncident resolution notes", () => {
  it("does not allow clearing notes on a resolved incident", async () => {
    const incident = {
      _id: "incident-a",
      status: "resolved",
      resolutionNotes: "Restarted the worker",
      activity: [],
      save: vi.fn(),
    };
    vi.spyOn(Incident, "findOne").mockResolvedValueOnce(incident);

    await expect(
      updateIncident("incident-a", { resolutionNotes: "  " }),
    ).rejects.toThrow("Resolution notes are required to resolve an incident");
    expect(incident.save).not.toHaveBeenCalled();
  });
});
