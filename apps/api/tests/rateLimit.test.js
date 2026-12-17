import { describe, expect, it, vi } from "vitest";
import { createRateLimiter } from "../src/middleware/rateLimit.js";

function request(ip = "127.0.0.1") {
  return { ip, socket: { remoteAddress: ip } };
}

describe("createRateLimiter", () => {
  it("limits a client within the window and allows requests after expiry", () => {
    vi.useFakeTimers();
    const middleware = createRateLimiter({ limit: 2, windowMs: 1000 });
    const next = vi.fn();

    middleware(request(), {}, next);
    middleware(request(), {}, next);
    middleware(request(), {}, next);
    expect(next.mock.calls[2][0]).toMatchObject({
      status: 429,
      code: "ASSISTANT_RATE_LIMITED",
    });

    vi.advanceTimersByTime(1000);
    middleware(request(), {}, next);
    expect(next).toHaveBeenCalledTimes(4);
    expect(next.mock.calls[3]).toEqual([]);
    vi.useRealTimers();
  });

  it("bounds tracked client state", () => {
    const middleware = createRateLimiter({ maxClients: 1 });
    const next = vi.fn();
    middleware(request("client-a"), {}, next);
    middleware(request("client-b"), {}, next);

    expect(next.mock.calls[1][0]).toMatchObject({ status: 429 });
  });
});
