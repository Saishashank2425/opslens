import { createHash } from "node:crypto";
import { Service } from "../models/Service.js";
import { Incident } from "../models/Incident.js";
import { ownership, scope, scopedSlug, workspaceId } from "../middleware/workspace.js";

const catalog = [
  ["database", "PostgreSQL Database", "Data", []],
  ["cache", "Redis Cache", "Platform", []],
  ["storage", "Object Storage", "Platform", []],
  ["auth", "Authentication Service", "Identity", ["cache"]],
  ["inventory", "Inventory Service", "Commerce", ["database", "cache"]],
  ["payments", "Payment Service", "Billing", ["database"]],
  ["notifications", "Notification Service", "Messaging", ["storage"]],
  ["checkout", "Order Service", "Commerce", ["inventory", "payments", "notifications"]],
  ["api", "API Gateway", "Platform", ["auth", "checkout"]],
  ["storefront", "Customer Portal", "Product", ["api"]],
];

const examples = [
  ["payments", "Payment worker CPU saturation", "high", "open", 9],
  ["notifications", "Delayed order confirmations", "medium", "investigating", 34],
  ["cache", "Redis cache eviction spike", "low", "resolved", 110],
  ["storage", "Receipt upload unavailable", "critical", "resolved", 190],
];

// Stable keys allow a partial or concurrent first load to converge without
// overwriting edits. Mark completion only after both collections are ready.
function seedId(key) {
  return createHash("sha256").update(workspaceId() + "/" + key).digest("hex").slice(0, 24);
}

export async function seedPublicWorkspace() {
  if (await Service.exists({ ...scope(), seedReady: true })) return;
  const owner = ownership();
  const now = Date.now();
  await Service.bulkWrite(catalog.map(([key, name, team, dependencies]) => ({
    updateOne: {
      filter: { _id: seedId(key), ...scope() },
      update: { $setOnInsert: {
        ...owner, name, team, slug: scopedSlug("opslens-demo-" + key),
        healthStatus: key === "payments" ? "degraded" : "healthy",
        dependencies: dependencies.map(seedId),
        createdAt: new Date(now), updatedAt: new Date(now),
      } },
      upsert: true, timestamps: false,
    },
  })));
  await Incident.bulkWrite(examples.map(([key, title, severity, status, minutes]) => {
    const start = new Date(now - minutes * 60000);
    const resolvedAt = status === "resolved" ? new Date(+start + 17 * 60000) : null;
    const activity = [{ type: "incident.created", message: title, createdAt: start }];
    if (resolvedAt) activity.push({ type: "incident.resolved", message: "Recovery verified", createdAt: resolvedAt });
    return { updateOne: {
      filter: { _id: seedId("example-" + key), ...scope() },
      update: { $setOnInsert: {
        ...owner, title, severity, status, serviceId: seedId(key),
        fingerprint: "example-" + key, createdAt: start, updatedAt: resolvedAt ?? start,
        firstSeenAt: start, lastSeenAt: start, occurrenceCount: 1, activity, resolvedAt,
        resolutionNotes: resolvedAt ? "Restored capacity and verified normal traffic." : "",
      } },
      upsert: true, timestamps: false,
    } };
  }));
  await Service.updateMany(scope(), { $set: { seedReady: true } });
}
