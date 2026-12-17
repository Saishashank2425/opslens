import express from "express";
import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { errorHandler } from "../src/middleware/errorHandler.js";
import {
  createPublicDemoGuard,
  isPublicDemoDeployment,
} from "../src/middleware/publicDemo.js";

function createTestApp(enabled) {
  const app = express();
  app.use(createPublicDemoGuard(enabled));
  app.get("/api/services", (_request, response) => {
    response.json({ data: [] });
  });
  app.use(errorHandler);
  return app;
}

describe("public demo deployment guard", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("blocks operational routes with a structured forbidden response", async () => {
    const response = await request(createTestApp(true)).get("/api/services");

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe("PUBLIC_DEMO_MODE");
  });

  it("leaves local operational routes enabled", async () => {
    const response = await request(createTestApp(false)).get("/api/services");

    expect(response.status).toBe(200);
  });

  it("fails closed on Vercel and honors the explicit public demo setting", () => {
    expect(isPublicDemoDeployment({ VERCEL: "1" })).toBe(true);
    expect(isPublicDemoDeployment({ PUBLIC_DEMO_MODE: "true" })).toBe(true);
    expect(isPublicDemoDeployment({ PUBLIC_DEMO_MODE: "false" })).toBe(false);
  });

  it("blocks operational routes but leaves demo validation reachable in Vercel mode", async () => {
    vi.stubEnv("PUBLIC_DEMO_MODE", "true");
    vi.resetModules();
    const { default: app } = await import("../src/app.js");

    const operational = await request(app).get("/api/services");
    const demo = await request(app)
      .post("/api/demo/failures")
      .set("Cookie", "opslens=" + "a".repeat(64))
      .send({ scenario: "not-a-demo-scenario" });

    expect(operational.status).toBe(403);
    expect(operational.body.error.code).toBe("PUBLIC_DEMO_MODE");
    expect(demo.status).toBe(400);
    expect(demo.body.error.code).toBe("VALIDATION_ERROR");
  });
});
