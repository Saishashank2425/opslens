import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app.js";

describe("dashboard query validation", () => {
  it("rejects reversed date windows", async () => {
    const response = await request(app).get(
      "/api/dashboard/summary?from=2026-02-01T00:00:00.000Z&to=2026-01-01T00:00:00.000Z",
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
