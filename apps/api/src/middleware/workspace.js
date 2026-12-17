import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomBytes } from "node:crypto";
import { ApiError } from "../utils/ApiError.js";

// Keep the bearer cookie out of MongoDB and out of API payloads.
const context = new AsyncLocalStorage();
export const workspaceId = () => context.getStore();

export function publicWorkspace(req, res, next) {
  res.set("Cache-Control", "private, no-store");
  let token = req.headers.cookie?.match(/(?:^|;\s*)opslens=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!token) {
    if (req.method !== "POST" || req.path !== "/initialize") {
      return next(new ApiError(401, "SESSION_REQUIRED", "Reload the page to start a demo session."));
    }
    token = randomBytes(32).toString("hex");
    res.cookie("opslens", token, {
      httpOnly: true, sameSite: "strict", secure: process.env.VERCEL === "1",
      path: "/api/demo", maxAge: 24 * 3600 * 1000,
    });
  }
  context.run(createHash("sha256").update(token).digest("hex"), next);
}

// Legacy local simulation records have no workspace field.
export function scope(demo = false) {
  const workspace = workspaceId();
  if (workspace) return { isDemo: true, workspace };
  return demo ? { isDemo: true, workspace: null } : { isDemo: { $ne: true } };
}

export function ownership() {
  return workspaceId() ? { ...scope(), expiresAt: new Date(Date.now() + 86400000) } : {};
}

// The original global unique slug index remains intact on existing Atlas databases.
export function scopedSlug(slug) {
  return workspaceId() ? workspaceId() + ":" + slug : slug;
}
