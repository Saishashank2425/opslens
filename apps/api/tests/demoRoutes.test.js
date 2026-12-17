import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app.js";

describe("demo API validation", () => {
  it("rejects unknown failure scenarios before touching demo data", async () => {
    const response = await request(app)
      .post("/api/demo/failures")
      .send({ scenario: "real-aws-action" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects extra fields on remediation decisions", async () => {
    const response = await request(app)
      .post(
        "/api/demo/incidents/507f1f77bcf86cd799439011/remediation/507f1f77bcf86cd799439012/decision",
      )
      .send({ decision: "approve", actor: "admin" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
