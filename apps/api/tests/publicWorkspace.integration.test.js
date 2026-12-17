import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { connectToDatabase } from "../src/config/database.js";
import { Service } from "../src/models/Service.js";
import { Incident } from "../src/models/Incident.js";

describe.runIf(process.env.RUN_DB_INTEGRATION === "true")("public workspace", () => {
  let app;
  const sessions = [];
  beforeAll(async () => {
    vi.stubEnv("PUBLIC_DEMO_MODE", "true");
    vi.stubEnv("GEMINI_API_KEY", "");
    app = (await import("../src/app.js")).default;
    const { config } = await import("../src/config/env.js");
    await connectToDatabase(config.mongoUri);
  }, 30000);

  afterAll(async () => {
    if (mongoose.connection.name === "opslens_test") {
      const filter = { workspace: { $in: sessions } };
      await Promise.all([Service.deleteMany(filter), Incident.deleteMany(filter)]);
    }
    await mongoose.disconnect();
    vi.unstubAllEnvs();
  });

  it("scopes analytics, edits, assistant, simulation and reset across two browsers", async () => {
    for (const path of ["dashboard/summary", "services", "incidents"]) {
      await request(app).get("/api/" + path).expect(403);
    }
    await request(app).post("/api/demo/reset").expect(401);
    const a = request.agent(app);
    const b = request.agent(app);
    const base = "/api/demo";
    for (const client of [a, b]) {
      const init = await client.post(base + "/initialize").expect(201);
      expect(init.body.data.services).toHaveLength(10);
      expect(init.body.data.incidents).toHaveLength(4);
      const row = await Service.findById(init.body.data.services[0]._id).select("+workspace");
      sessions.push(row.workspace);
    }
    expect(sessions[0]).not.toBe(sessions[1]);
    const services = base + "/services";
    const incidents = base + "/incidents";
    const summary = base + "/dashboard/summary";
    const before = (await a.get(summary).expect(200)).body.data;
    await a.post(services).send({ name: "" }).expect(400);
    const create = async (client, name) => (await client.post(services).send({ name }).expect(201)).body.data._id;
    const id = await create(a, "Worker");
    const other = await create(b, "Worker");
    const dep = await create(a, "Queue");
    await a.patch(services + "/" + id).send({ dependencies: [dep] }).expect(200);
    await a.patch(services + "/" + dep).send({ dependencies: [id] }).expect(400);
    await b.get(services + "/" + id).expect(404);
    const impact = await a.get(services + "/" + dep + "/blast-radius").expect(200);
    expect(impact.body.data.affectedServices).toHaveLength(1);
    const body = { serviceId: id, title: "High CPU usage", severity: "high" };
    const incident = (await a.post(incidents).send(body).expect(201)).body.data._id;
    const duplicate = await a.post(incidents).send(body).expect(200);
    expect(duplicate.body.data.occurrenceCount).toBe(2);
    const detail = incidents + "/" + incident;
    await b.get(detail).expect(404);
    await b.post(detail + "/remediation").expect(404);
    const explanation = await a.post(detail + "/assistant").expect(200);
    expect(explanation.body.data.source).toBe("rule_based");
    await a.patch(detail).send({ status: "investigating" }).expect(200);
    await a.patch(detail).send({ status: "resolved", resolutionNotes: "Capacity restored" }).expect(200);
    expect((await a.get(summary)).body.data.totals.duplicateAlertsConsolidated).toBe(before.totals.duplicateAlertsConsolidated + 1);
    const reload = await a.post(base + "/initialize").expect(201);
    expect(reload.body.data.services).toHaveLength(12);
    expect(reload.body.data.incidents).toHaveLength(5);
    await a.post(base + "/failures").send({ scenario: "database-connectivity" }).expect(201);
    const reset = await a.post(base + "/reset").expect(200);
    expect(reset.body.data.services).toHaveLength(10);
    expect(reset.body.data.incidents).toHaveLength(4);
    await b.get(services + "/" + other).expect(200);
  }, 30000);
});
