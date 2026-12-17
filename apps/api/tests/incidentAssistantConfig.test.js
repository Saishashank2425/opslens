import { describe, expect, it } from "vitest";
import { getIncidentAssistantConfig } from "../src/config/incidentAssistant.js";

describe("getIncidentAssistantConfig", () => {
  it("uses safe optional defaults when Gemini is not configured", () => {
    expect(getIncidentAssistantConfig({})).toEqual({
      geminiApiKey: "",
      geminiModel: "gemini-2.5-flash",
      geminiTimeoutMs: 15000,
    });
  });

  it("reads provider settings and rejects invalid timeouts", () => {
    expect(getIncidentAssistantConfig({
      GEMINI_API_KEY: "local-key",
      GEMINI_MODEL: "gemini-custom",
      GEMINI_TIMEOUT_MS: "5000",
    })).toEqual({
      geminiApiKey: "local-key",
      geminiModel: "gemini-custom",
      geminiTimeoutMs: 5000,
    });

    expect(() => getIncidentAssistantConfig({ GEMINI_TIMEOUT_MS: "0" }))
      .toThrow("GEMINI_TIMEOUT_MS must be an integer between 1000 and 30000");
  });
});
