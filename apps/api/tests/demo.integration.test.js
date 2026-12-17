import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import { connectToDatabase } from "../src/config/database.js";
import { Incident } from "../src/models/Incident.js";
import { Service } from "../src/models/Service.js";
import { resetDemoWorkspace } from "../src/services/demo.service.js";

const runIntegration = process.env.RUN_DB_INTEGRATION === "true";
const databaseSuite = runIntegration ? describe : describe.skip;

databaseSuite("MongoDB demo workflow integration", () => {
  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    const { config } = await import("../src/config/env.js");
    await connectToDatabase(config.mongoUri, config.dnsServers);
    await Promise.all([Service.init(), Incident.init()]);
    await resetDemoWorkspace();
  }, 30000);

  afterAll(async () => {
    await resetDemoWorkspace();
    await mongoose.disconnect();
  }, 30000);

  it("initializes, simulates, deduplicates, resolves, persists, and resets demo data", async () => {
    const initialized = await request(app).post("/api/demo/initialize");
    expect(initialized.status).toBe(201);
    expect(initialized.body.data.services).toHaveLength(8);

    const failure = await request(app)
      .post("/api/demo/failures")
      .send({ scenario: "database-connectivity" });
    expect(failure.status).toBe(201);
    expect(failure.body.data.affectedServices.length).toBeGreaterThan(0);
    const incidentId = failure.body.data.incident._id;

    const duplicate = await request(app).post(
      `/api/demo/incidents/${incidentId}/duplicates`,
    );
    expect(duplicate.status).toBe(200);
    expect(duplicate.body.data.incident.occurrenceCount).toBe(2);

    const recommendation = await request(app).post(
      `/api/demo/incidents/${incidentId}/remediation`,
    );
    expect(recommendation.status).toBe(201);
    const actionId = recommendation.body.data._id;

    const decision = await request(app)
      .post(
        `/api/demo/incidents/${incidentId}/remediation/${actionId}/decision`,
      )
      .send({ decision: "approve" });
    expect(decision.status).toBe(200);

    const execution = await request(app).post(
      `/api/demo/incidents/${incidentId}/remediation/${actionId}/execute`,
    );
    expect(execution.status).toBe(200);

    const verification = await request(app)
      .post(
        `/api/demo/incidents/${incidentId}/remediation/${actionId}/verify`,
      )
      .send({ result: "healthy" });
    expect(verification.status).toBe(200);
    expect(verification.body.data.status).toBe("resolved");

    const persisted = await request(app).get("/api/demo");
    expect(persisted.body.data.incidents[0].occurrenceCount).toBe(2);
    expect(persisted.body.data.incidents[0].status).toBe("resolved");

    const reset = await request(app).post("/api/demo/reset");
    expect(reset.status).toBe(200);
    expect((await request(app).get("/api/demo")).body.data.initialized).toBe(
      false,
    );
  }, 30000);
});
