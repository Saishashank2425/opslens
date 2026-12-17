import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app.js";

describe("incident request validation", () => {
  it("validates the incident ID before invoking the assistant", async () => {
    const response = await request(app).post("/api/incidents/not-an-id/assistant");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects immutable identity fields in incident updates", async () => {
    const response = await request(app)
      .patch("/api/incidents/507f1f77bcf86cd799439011")
      .send({ serviceId: "507f1f77bcf86cd799439012" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects unsupported incident lifecycle values", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send({
        serviceId: "507f1f77bcf86cd799439011",
        title: "API timeout",
        severity: "high",
        status: "resolved",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
