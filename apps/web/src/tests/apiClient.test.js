import { afterEach, describe, expect, it, vi } from "vitest";
import { queryString, request } from "../api/client.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API client", () => {
  it("maps JSON API errors into an ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 409,
        ok: false,
        json: async () => ({
          error: {
            code: "SERVICE_IN_USE",
            message: "Service is still referenced",
            details: [],
          },
        }),
      }),
    );

    await expect(request("/api/services/example")).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      code: "SERVICE_IN_USE",
      message: "Service is still referenced",
    });
  });

  it("handles no-content responses and safely encodes query parameters", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ status: 204, ok: true }),
    );

    await expect(request("/api/services/example", { method: "DELETE" })).resolves.toBeNull();
    expect(queryString({ q: "api timeout", status: "", page: 2 })).toBe(
      "?q=api+timeout&page=2",
    );
  });
});
