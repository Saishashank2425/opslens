import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const configPath = fileURLToPath(new URL("../../../vercel.json", import.meta.url));
const vercelConfig = JSON.parse(readFileSync(configPath, "utf8"));

describe("Vercel multi-service configuration", () => {
  it("routes the original API paths to the Express service before the SPA", () => {
    expect(vercelConfig.services.api.root).toBe("apps/api");
    expect(vercelConfig.services.api.framework).toBe("express");
    expect(vercelConfig.services.api.entrypoint).toBe("src/serverless.js");
    expect(vercelConfig.rewrites[0]).toEqual({
      source: "/api/(.*)",
      destination: { service: "api" },
    });
    expect(vercelConfig.rewrites[1].destination).toEqual({ service: "web" });
  });

  it("defines workspace build commands and a frontend SPA fallback", () => {
    expect(vercelConfig.services.api.installCommand).toBe("cd ../.. && npm ci");
    expect(vercelConfig.services.web.buildCommand).toContain(
      "cd ../.. && npm run build --workspace=apps/web",
    );
    expect(vercelConfig.services.web.rewrites).toContainEqual({
      source: "/(.*)",
      destination: "/index.html",
    });
  });
});
