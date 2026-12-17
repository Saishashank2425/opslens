import { describe, expect, it } from "vitest";
import { selectRemediationPlaybook } from "../src/services/remediationPlaybooks.js";

describe("selectRemediationPlaybook", () => {
  it.each([
    ["Database connectivity failure", "database-connectivity"],
    ["Application unavailable", "application-unavailable"],
    ["High CPU utilization", "high-cpu"],
    ["Memory exhaustion", "memory-exhaustion"],
  ])("matches %s to %s", (title, playbookId) => {
    expect(selectRemediationPlaybook({ title }).id).toBe(playbookId);
  });

  it("returns no recommendation for an unmatched incident", () => {
    expect(selectRemediationPlaybook({ title: "Unknown alert" })).toBeNull();
  });
});
