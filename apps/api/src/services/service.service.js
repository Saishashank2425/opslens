import { scope, ownership, scopedSlug } from "../middleware/workspace.js";
import mongoose from "mongoose";
import { Incident } from "../models/Incident.js";
import { Service } from "../models/Service.js";
import { ApiError } from "../utils/ApiError.js";
import {
  getAffectedServices,
  introducesDependencyCycle,
} from "./serviceGraph.js";

function normalizeSlug(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function mapDuplicateKey(error) {
  if (error?.code === 11000) {
    throw new ApiError(409, "SERVICE_NAME_TAKEN", "A service with this name already exists");
  }
  throw error;
}

async function validateDependencies(serviceId, dependencyIds) {
  const normalizedIds = dependencyIds.map(String);
  if (new Set(normalizedIds).size !== normalizedIds.length) {
    throw new ApiError(400, "DUPLICATE_DEPENDENCY", "Dependencies must be unique");
  }
  if (normalizedIds.includes(String(serviceId))) {
    throw new ApiError(400, "SELF_DEPENDENCY", "A service cannot depend on itself");
  }

  if (normalizedIds.length === 0) {
    return;
  }

  const existingServices = await Service.find({
    _id: { $in: normalizedIds },
    ...scope(),
  })
    .select("_id")
    .lean();
  if (existingServices.length !== normalizedIds.length) {
    throw new ApiError(400, "DEPENDENCY_NOT_FOUND", "One or more dependencies do not exist");
  }

  const graph = await Service.find({ ...scope() })
    .select("_id dependencies")
    .lean();
  if (introducesDependencyCycle(serviceId, normalizedIds, graph)) {
    throw new ApiError(400, "DEPENDENCY_CYCLE", "This change would create a dependency cycle");
  }
}

export async function listServices() {
  return Service.find({ ...scope() })
    .select("name slug description team healthStatus dependencies createdAt updatedAt")
    .populate("dependencies", "name slug")
    .sort({ name: 1 });
}

export async function getService(id) {
  const service = await Service.findOne({
    _id: id,
    ...scope(),
  }).populate("dependencies", "name slug");
  if (!service) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }
  return service;
}

export async function createService(input) {
  const slug = normalizeSlug(input.name);
  if (!slug) {
    throw new ApiError(400, "INVALID_SERVICE_NAME", "Name must contain letters or numbers");
  }

  const service = new Service({
    name: input.name.trim(),
    slug: scopedSlug(slug),
    ...ownership(),
    description: input.description ?? "",
    team: input.team ?? "",
    dependencies: input.dependencies ?? [],
  });
  await validateDependencies(service._id, service.dependencies);

  try {
    await service.save();
    return getService(service._id);
  } catch (error) {
    mapDuplicateKey(error);
  }
}

export async function updateService(id, input) {
  const service = await Service.findOne({ _id: id, ...scope() });
  if (!service) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  if (input.dependencies !== undefined) {
    await validateDependencies(service._id, input.dependencies);
    service.dependencies = input.dependencies;
  }
  if (input.name !== undefined) {
    const slug = normalizeSlug(input.name);
    if (!slug) {
      throw new ApiError(400, "INVALID_SERVICE_NAME", "Name must contain letters or numbers");
    }
    service.name = input.name.trim();
    if (!service.slug.includes(":opslens-demo-")) service.slug = scopedSlug(slug);
  }
  if (input.description !== undefined) {
    service.description = input.description;
  }
  if (input.team !== undefined) {
    service.team = input.team;
  }

  try {
    await service.save();
    return getService(service._id);
  } catch (error) {
    mapDuplicateKey(error);
  }
}

export async function deleteService(id) {
  const service = await Service.findOne({ _id: id, ...scope() });
  if (!service) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  const dependent = await Service.exists({ dependencies: service._id });
  const incident = await Incident.exists({ serviceId: service._id });
  if (dependent || incident) {
    throw new ApiError(
      409,
      "SERVICE_IN_USE",
      "Delete related incidents and remove dependent services before deleting it",
    );
  }

  await service.deleteOne();
}

export async function getBlastRadius(id) {
  const service = await Service.findOne({
    _id: id,
    ...scope(),
  }).select("name slug").lean();
  if (!service) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  const services = await Service.find({ ...scope() })
    .select("_id name dependencies")
    .lean();
  return {
    service,
    affectedServices: getAffectedServices(id, services).sort(
      (left, right) =>
        left.depth - right.depth || left.name.localeCompare(right.name),
    ),
  };
}

export function isValidServiceId(id) {
  return mongoose.isValidObjectId(id);
}
