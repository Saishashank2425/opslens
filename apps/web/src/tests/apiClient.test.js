import { afterEach, describe, expect, it, vi } from "vitest";
import { queryString, request } from "../api/client.js";
import { explainIncident } from "../api/incidents.js";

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

  it("requests a read-only incident explanation from the API", async () => {
    const data = {
      source: "rule_based",
      analysis: {
        explanation: "A service is unavailable.",
        businessImpact: "Impact is not confirmed.",
        causeHypotheses: ["A dependency may be unavailable."],
        investigationSteps: ["Check service health."],
        recommendedActions: ["Use the approved runbook."],
      },
    };
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ data }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(explainIncident("incident-id")).resolves.toEqual(data);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/incidents/incident-id/assistant",
      expect.objectContaining({ method: "POST" }),
    );
  });
});

describe("API availability", () => {
  it("rejects a successful HTML fallback instead of treating it as data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html></html>")));
    await expect(request("/api/demo")).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("reports an unreachable server without retrying a mutation", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(request("/api/demo/reset", { method: "POST" })).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("distinguishes a timeout from a network failure", async () => {
    const signal = AbortSignal.abort(new DOMException("Timed out", "TimeoutError"));
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(signal.reason));
    await expect(request("/api/demo", { signal })).rejects.toMatchObject({ code: "TIMEOUT" });
  });
});

it("initializes once and routes public pages through the demo API", async () => {
  const { connectWorkspace } = await import("../api/client.js");
  const fetchMock = vi.fn(async () => Response.json({ publicDemo: true }));
  vi.stubGlobal("fetch", fetchMock);
  await Promise.all([connectWorkspace(), connectWorkspace()]);
  for (const path of ["dashboard/summary", "services", "incidents?page=1"]) {
    await request("/api/" + path);
  }
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    "/api/health", "/api/demo/initialize", "/api/demo/dashboard/summary",
    "/api/demo/services", "/api/demo/incidents?page=1",
  ]);
  fetchMock.mockImplementation(async () => Response.json({}));
  await connectWorkspace();
  await request("/api/services");
  expect(fetchMock.mock.calls.at(-1)[0]).toBe("/api/services");
});
