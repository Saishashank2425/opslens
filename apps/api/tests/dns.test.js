import dns from "node:dns";
import mongoose from "mongoose";
import { afterEach, describe, expect, it, vi } from "vitest";
import { connectToDatabase } from "../src/config/database.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("connectToDatabase DNS configuration", () => {
  it("sets configured DNS servers before connecting Mongoose", async () => {
    const calls = [];
    vi.spyOn(dns, "setServers").mockImplementation((servers) => {
      calls.push(["dns", servers]);
    });
    vi.spyOn(mongoose, "connect").mockImplementation(async () => {
      calls.push(["mongoose"]);
      return mongoose;
    });

    await connectToDatabase("mongodb://example.invalid/opslens", [
      "192.0.2.1",
      "2001:db8::1",
    ]);

    expect(calls).toEqual([
      ["dns", ["192.0.2.1", "2001:db8::1"]],
      ["mongoose"],
    ]);
  });

  it("keeps the system DNS defaults when no servers are configured", async () => {
    const setServers = vi.spyOn(dns, "setServers");
    const connect = vi
      .spyOn(mongoose, "connect")
      .mockResolvedValue(mongoose);

    await connectToDatabase("mongodb://example.invalid/opslens");

    expect(setServers).not.toHaveBeenCalled();
    expect(connect).toHaveBeenCalledOnce();
  });
});

describe("DNS_SERVERS environment configuration", () => {
  it("parses a comma-separated list and trims whitespace", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv(
      "MONGODB_TEST_URI",
      "mongodb+srv://test:test@example.invalid/opslens_test",
    );
    vi.stubEnv("DNS_SERVERS", "192.0.2.1, 2001:db8::1 ");

    const { config } = await import("../src/config/env.js");

    expect(config.dnsServers).toEqual(["192.0.2.1", "2001:db8::1"]);
  });

  it("uses an empty list when the variable is blank", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv(
      "MONGODB_TEST_URI",
      "mongodb+srv://test:test@example.invalid/opslens_test",
    );
    vi.stubEnv("DNS_SERVERS", "");

    const { config } = await import("../src/config/env.js");

    expect(config.dnsServers).toEqual([]);
  });
});
