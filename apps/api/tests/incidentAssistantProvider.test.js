import { describe, expect, it, vi } from "vitest";
import {
  requestGeminiAnalysis,
  validateAssistantAnalysis,
} from "../src/services/incidentAssistantProvider.js";

const analysis = {
  explanation: "The service reports a database connectivity issue.",
  businessImpact: "Checkout may be affected; this is not confirmed.",
  causeHypotheses: ["A network interruption may be involved."],
  investigationSteps: ["Check database reachability."],
  recommendedActions: ["Follow the approved database runbook."],
};

const settings = {
  geminiApiKey: "test-key",
  geminiModel: "gemini-test",
  geminiTimeoutMs: 1000,
};

describe("incident assistant provider response validation", () => {
  it("accepts only the complete structured response", () => {
    expect(validateAssistantAnalysis(analysis)).toEqual(analysis);
    expect(validateAssistantAnalysis({ ...analysis, causeHypotheses: [] })).toBeNull();
    expect(validateAssistantAnalysis({ ...analysis, extra: "unexpected" })).toBeNull();
  });

  it("returns parsed Gemini JSON and sends the key only in the auth header", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: JSON.stringify(analysis) }] } }],
      }),
    });

    await expect(
      requestGeminiAnalysis({ incident: { title: "Database unavailable" } }, settings, fetchImpl),
    ).resolves.toEqual(analysis);

    const [url, options] = fetchImpl.mock.calls[0];
    expect(url.pathname).toContain("/models/gemini-test:generateContent");
    expect(url.search).toBe("");
    expect(url.href).not.toContain("test-key");
    expect(options.headers["x-goog-api-key"]).toBe("test-key");
    expect(JSON.parse(options.body).contents[0].parts[0].text)
      .toContain("Database unavailable");
  });

  it("does not call Gemini when no key is configured", async () => {
    const fetchImpl = vi.fn();

    await expect(
      requestGeminiAnalysis({}, { ...settings, geminiApiKey: "" }, fetchImpl),
    ).resolves.toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects malformed or unsuccessful provider responses", async () => {
    const malformedFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: '{"explanation":"partial"}' }] } }],
      }),
    });
    const failedFetch = vi.fn().mockResolvedValue({ ok: false });

    await expect(requestGeminiAnalysis({}, settings, malformedFetch)).rejects.toThrow();
    await expect(requestGeminiAnalysis({}, settings, failedFetch)).rejects.toThrow();
  });

  it("aborts a provider request after the configured timeout", async () => {
    let requestSignal;
    const fetchImpl = vi.fn((_url, options) => {
      requestSignal = options.signal;
      return new Promise((_resolve, reject) => {
        requestSignal.addEventListener("abort", () => reject(new Error("aborted")), {
          once: true,
        });
      });
    });

    await expect(
      requestGeminiAnalysis({}, { ...settings, geminiTimeoutMs: 1 }, fetchImpl),
    ).rejects.toThrow("aborted");
    expect(requestSignal.aborted).toBe(true);
  });
});
