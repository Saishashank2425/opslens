import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectToDatabase } from "../src/config/database.js";
import { Incident } from "../src/models/Incident.js";
import { Service } from "../src/models/Service.js";
import { createIncident, updateIncident } from "../src/services/incident.service.js";

const runIntegration = process.env.RUN_DB_INTEGRATION === "true";
const databaseSuite = runIntegration ? describe : describe.skip;
const testId = `it-${randomUUID().replaceAll("-", "")}`;

databaseSuite("MongoDB incident integration", () => {
  let serviceIds = [];

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    const { config } = await import("../src/config/env.js");
    await connectToDatabase(config.mongoUri, config.dnsServers);
    await Promise.all([Service.init(), Incident.init()]);
    const services = await Service.create([
      { name: `${testId} Service A`, slug: `${testId}-a` },
      { name: `${testId} Service B`, slug: `${testId}-b` },
    ]);
    serviceIds = services.map((service) => service._id);
  }, 30000);

  afterAll(async () => {
    if (serviceIds.length > 0) {
      await Incident.deleteMany({ serviceId: { $in: serviceIds } });
      await Service.deleteMany({ _id: { $in: serviceIds } });
    }
    await mongoose.disconnect();
  }, 30000);

  it("consolidates concurrent duplicate alerts and appends every event", async () => {
    const input = {
      serviceId: serviceIds[0],
      title: `${testId} concurrency test`,
      severity: "high",
      fingerprint: `${testId}:same-alert`,
    };

    const results = await Promise.all(
      Array.from({ length: 8 }, () => createIncident(input)),
    );
    const incidents = await Incident.find({
      serviceId: serviceIds[0],
      fingerprint: input.fingerprint,
    });

    expect(incidents).toHaveLength(1);
    expect(incidents[0].occurrenceCount).toBe(8);
    expect(incidents[0].activity).toHaveLength(8);
    expect(results.filter((result) => result.isDuplicate)).toHaveLength(7);
  }, 30000);

  it("creates a fresh record when the same alert recurs after resolution", async () => {
    const input = {
      serviceId: serviceIds[0],
      title: `${testId} recurring test`,
      severity: "medium",
      fingerprint: `${testId}:recurring`,
    };
    const initial = await createIncident(input);
    const resolved = await updateIncident(initial.incident._id, {
      status: "resolved",
      resolutionNotes: "Resolved by integration test",
    });
    const recurrence = await createIncident(input);

    expect(resolved.status).toBe("resolved");
    expect(recurrence.isDuplicate).toBe(false);
    expect(String(recurrence.incident._id)).not.toBe(
      String(initial.incident._id),
    );
    expect(recurrence.incident.occurrenceCount).toBe(1);
  }, 30000);

  it("scopes identical external fingerprints to separate services", async () => {
    const fingerprint = `${testId}:service-scope`;
    const shared = {
      title: `${testId} shared signature`,
      severity: "low",
      fingerprint,
    };
    const first = await createIncident({
      ...shared,
      serviceId: serviceIds[0],
    });
    const second = await createIncident({
      ...shared,
      serviceId: serviceIds[1],
    });

    expect(first.isDuplicate).toBe(false);
    expect(second.isDuplicate).toBe(false);
  }, 30000);
});
