import { describe, expect, it } from "vitest";
import {
  assertStatusTransition,
  deriveFingerprint,
  normalizeFingerprint,
} from "../src/services/incidentRules.js";

describe("incident rules", () => {
  it("normalizes supplied fingerprints and derives stable title fingerprints", () => {
    expect(normalizeFingerprint("  ERR-ABC  ")).toBe("err-abc");
    expect(deriveFingerprint("  API   timeout ")).toBe(
      deriveFingerprint("api timeout"),
    );
  });

  it("allows only forward lifecycle transitions", () => {
    expect(() => assertStatusTransition("open", "investigating", "")).not.toThrow();
    expect(() => assertStatusTransition("open", "resolved", "Fixed")).not.toThrow();
    expect(() =>
      assertStatusTransition("investigating", "resolved", "Fixed"),
    ).not.toThrow();
    expect(() =>
      assertStatusTransition("resolved", "open", "Fixed"),
    ).toThrowError("Cannot transition an incident from resolved to open");
  });

  it("requires non-blank resolution notes", () => {
    expect(() => assertStatusTransition("open", "resolved", "  ")).toThrowError(
      "Resolution notes are required to resolve an incident",
    );
  });
});
