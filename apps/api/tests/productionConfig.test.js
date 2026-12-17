import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("production API configuration", () => {
  it("requires the opslens runtime URI but not test database credentials", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("MONGODB_URI", "mongodb://example.test/opslens");
    vi.stubEnv("MONGODB_TEST_URI", "");
    vi.stubEnv("GEMINI_TIMEOUT_MS", "15000");

    const { config } = await import("../src/config/env.js");

    expect(config.mongoUri).toBe("mongodb://example.test/opslens");
  });
});
