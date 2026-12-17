import { scope, scopedSlug, workspaceId } from "../middleware/workspace.js";
import { seedPublicWorkspace } from "./publicSeed.js";
import { Incident } from "../models/Incident.js";
import { Service } from "../models/Service.js";
import { ApiError } from "../utils/ApiError.js";
import { createIncident } from "./incident.service.js";
import { getAffectedServices } from "./serviceGraph.js";
import { seedDemo } from "./demoSeed.js";

const demoScenarios = {
  "database-connectivity": {
    serviceSlug: "opslens-demo-database",
    title: "Database connectivity failure",
    description:
      "The storefront cannot establish a connection to its primary database.",
    severity: "critical",
    fingerprint: "opslens-demo:database-connectivity",
  },
  "application-unavailable": {
    serviceSlug: "opslens-demo-api",
    title: "Application unavailable",
    description: "The e-commerce API is not responding to health checks.",
    severity: "high",
    fingerprint: "opslens-demo:application-unavailable",
  },
  "high-cpu": {
    serviceSlug: "opslens-demo-api",
    title: "High CPU utilization",
    description: "The e-commerce API is under sustained CPU pressure.",
    severity: "high",
    fingerprint: "opslens-demo:high-cpu",
  },
  "memory-exhaustion": {
    serviceSlug: "opslens-demo-api",
    title: "Memory exhaustion",
    description: "The e-commerce API is approaching its memory limit.",
    severity: "critical",
    fingerprint: "opslens-demo:memory-exhaustion",
  },
};

function getPotentialImpact(rootId, services) {
  const affected = getAffectedServices(rootId, services);
  return affected.sort(
    (left, right) =>
      left.depth - right.depth || left.name.localeCompare(right.name),
  );
}

export async function getDemoWorkspace() {
  const [serviceDocuments, incidents] = await Promise.all([
    Service.find({ ...scope(true) })
      .populate("dependencies", "name slug")
      .sort({ name: 1 }),
    Incident.find({ ...scope(true) })
      .populate("serviceId", "name slug healthStatus")
      .sort({ createdAt: -1, _id: -1 }),
  ]);
  const services = serviceDocuments.map((service) => service.toObject());
  const graph = services.map((service) => ({
    _id: service._id,
    name: service.name,
    dependencies: service.dependencies.map((dependency) => dependency._id),
  }));
  const failedServices = services.filter(
    (service) => service.healthStatus === "failed",
  );
  const impactDepthById = new Map();
  for (const failedService of failedServices) {
    for (const affected of getPotentialImpact(failedService._id, graph)) {
      const currentDepth = impactDepthById.get(affected.id);
      if (currentDepth === undefined || affected.depth < currentDepth) {
        impactDepthById.set(affected.id, affected.depth);
      }
    }
  }

  return {
    initialized: services.length > 0,
    services: services.map((service) => ({
      ...service,
      impactDepth: impactDepthById.get(String(service._id)) ?? null,
      impactState:
        service.healthStatus === "failed"
          ? "failed"
          : impactDepthById.get(String(service._id)) === 1
            ? "direct"
            : impactDepthById.has(String(service._id))
              ? "potential"
              : service.healthStatus ?? "healthy",
    })),
    incidents,
  };
}

export async function initializeDemoWorkspace() {
  if (workspaceId()) await seedPublicWorkspace();
  else await seedDemo();
  return getDemoWorkspace();
}

export async function simulateDemoFailure(scenarioId) {
  const scenario = demoScenarios[scenarioId];
  if (!scenario) {
    throw new ApiError(400, "INVALID_DEMO_SCENARIO", "Unknown demo scenario");
  }

  const service = await Service.findOne({
    slug: scopedSlug(scenario.serviceSlug),
    ...scope(true),
  });
  if (!service) {
    throw new ApiError(
      409,
      "DEMO_NOT_INITIALIZED",
      "Initialize the demo workspace before simulating a failure",
    );
  }

  service.healthStatus = "failed";
  await service.save();
  const result = await createIncident({
    serviceId: service._id,
    title: scenario.title,
    description: scenario.description,
    severity: scenario.severity,
    fingerprint: scenario.fingerprint,
  }, { isDemo: true });
  const incident = await Incident.findOne({
    _id: result.incident._id,
    ...scope(true),
  });
  const eventTime = new Date();
  incident.activity.push({
    type: "demo.failure_simulated",
    message: `Simulated infrastructure failure on ${service.name}`,
    createdAt: eventTime,
  });
  await incident.save();

  const services = await Service.find({ ...scope(true) })
    .select("_id name dependencies")
    .lean();
  return {
    incident,
    isDuplicate: result.isDuplicate,
    service,
    affectedServices: getPotentialImpact(service._id, services),
  };
}

export async function simulateDuplicateAlert(incidentId) {
  const existing = await Incident.findOne({
    _id: incidentId,
    ...scope(true),
    status: { $in: ["open", "investigating"] },
  });
  if (!existing) {
    throw new ApiError(
      404,
      "ACTIVE_DEMO_INCIDENT_NOT_FOUND",
      "Active demo incident not found",
    );
  }

  const result = await createIncident({
    serviceId: existing.serviceId,
    title: existing.title,
    description: existing.description,
    severity: existing.severity,
    fingerprint: existing.fingerprint,
  }, { isDemo: true });
  return result;
}

export async function resetDemoWorkspace() {
  const demoServices = await Service.find({ ...scope(true) })
    .select("_id")
    .lean();
  const serviceIds = demoServices.map((service) => service._id);
  if (serviceIds.length > 0) {
    const externalDependency = await Service.exists({
      isDemo: { $ne: true },
      dependencies: { $in: serviceIds },
    });
    const externalIncident = await Incident.exists({
      isDemo: { $ne: true },
      serviceId: { $in: serviceIds },
    });
    if (externalDependency || externalIncident) {
      throw new ApiError(
        409,
        "DEMO_DATA_IN_USE",
        "Demo data is referenced outside the demo workspace and cannot be reset",
      );
    }
  }

  await Incident.deleteMany({ ...scope(true) });
  await Service.deleteMany({ ...scope(true) });
  if (workspaceId()) return initializeDemoWorkspace();
  return { initialized: false, services: [], incidents: [] };
}

export const demoScenarioIds = Object.keys(demoScenarios);
