import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app.js";

describe("service request validation", () => {
  it("rejects an empty service name before accessing MongoDB", async () => {
    const response = await request(app)
      .post("/api/services")
      .send({ name: "" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "name" }),
      ]),
    );
  });

  it("rejects malformed service IDs", async () => {
    const response = await request(app).get("/api/services/not-an-id");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });
});
