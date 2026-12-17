import { scope, ownership } from "../middleware/workspace.js";
import { Incident } from "../models/Incident.js";
import { Service } from "../models/Service.js";
import { ApiError } from "../utils/ApiError.js";
import {
  assertResolutionNotes,
  assertStatusTransition,
  deriveFingerprint,
  normalizeFingerprint,
} from "./incidentRules.js";

const ACTIVE_STATUSES = ["open", "investigating"];
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const MAX_CREATE_ATTEMPTS = 5;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

function duplicateConflict() {
  return new ApiError(
    409,
    "INCIDENT_DEDUPLICATION_CONFLICT",
    "Could not safely consolidate this alert; retry the request",
  );
}

async function incrementActiveOccurrence(serviceId, fingerprint, isDemo) {
  const seenAt = new Date();
  return Incident.findOneAndUpdate(
    {
      serviceId,
      fingerprint,
      ...scope(isDemo),
      status: { $in: ACTIVE_STATUSES },
    },
    {
      $inc: { occurrenceCount: 1 },
      $set: { lastSeenAt: seenAt },
      $push: {
        activity: {
          type: "alert.duplicate",
          message: "Duplicate alert received",
          createdAt: seenAt,
        },
      },
    },
    { returnDocument: "after", runValidators: true },
  );
}

export async function createIncident(input, { isDemo = false } = {}) {
  const service = await Service.findOne({
    _id: input.serviceId,
    ...scope(isDemo),
  }).select("_id");
  if (!service) {
    throw new ApiError(404, "SERVICE_NOT_FOUND", "Service not found");
  }

  const fingerprint = normalizeFingerprint(
    input.fingerprint || deriveFingerprint(input.title),
  );
  if (!fingerprint) {
    throw new ApiError(400, "INVALID_FINGERPRINT", "Fingerprint cannot be empty");
  }

  for (let attempt = 0; attempt < MAX_CREATE_ATTEMPTS; attempt += 1) {
    const duplicate = await incrementActiveOccurrence(
      input.serviceId,
      fingerprint,
      isDemo,
    );
    if (duplicate) {
      return { incident: duplicate, isDuplicate: true };
    }

    const now = new Date();
    try {
      const [incident] = await Incident.create([
        {
          serviceId: input.serviceId,
          isDemo,
          ...ownership(),
          title: input.title.trim(),
          description: input.description ?? "",
          severity: input.severity,
          fingerprint,
          occurrenceCount: 1,
          firstSeenAt: now,
          lastSeenAt: now,
          activity: [
            {
              type: "incident.created",
              message: "Incident created from alert",
              createdAt: now,
            },
          ],
        },
      ]);
      return { incident, isDuplicate: false };
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
    }
  }

  throw duplicateConflict();
}

export async function listIncidents(query) {
  const page = Number.parseInt(query.page, 10) || DEFAULT_PAGE;
  const limit = Number.parseInt(query.limit, 10) || DEFAULT_LIMIT;
  const filter = { ...scope() };

  if (query.status) filter.status = query.status;
  if (query.severity) filter.severity = query.severity;
  if (query.serviceId) filter.serviceId = query.serviceId;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lt = new Date(query.to);
  }
  if (query.q) {
    const term = new RegExp(escapeRegex(query.q), "i");
    filter.$or = [{ title: term }, { description: term }];
  }

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate("serviceId", "name slug")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);
  return {
    data: incidents,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getIncident(id) {
  const incident = await Incident.findOne({
    _id: id,
    ...scope(),
  }).populate("serviceId", "name slug");
  if (!incident) {
    throw new ApiError(404, "INCIDENT_NOT_FOUND", "Incident not found");
  }
  incident.activity.sort((left, right) => left.createdAt - right.createdAt);
  return incident;
}

export async function getIncidentTimeline(id) {
  const incident = await Incident.findOne({
    _id: id,
    ...scope(),
  }).select("activity");
  if (!incident) {
    throw new ApiError(404, "INCIDENT_NOT_FOUND", "Incident not found");
  }
  return incident.activity.sort((left, right) => left.createdAt - right.createdAt);
}

export async function updateIncident(id, input) {
  const incident = await Incident.findOne({ _id: id, ...scope() });
  if (!incident) {
    throw new ApiError(404, "INCIDENT_NOT_FOUND", "Incident not found");
  }

  const changes = {};
  const fields = ["title", "description", "severity", "rootCause", "resolutionNotes"];
  for (const field of fields) {
    if (input[field] !== undefined && input[field] !== incident[field]) {
      changes[field] = { from: incident[field], to: input[field] };
    }
  }

  if (input.status !== undefined && input.status !== incident.status) {
    assertStatusTransition(
      incident.status,
      input.status,
      input.resolutionNotes ?? incident.resolutionNotes,
    );
    changes.status = { from: incident.status, to: input.status };
  }

  if (
    (input.status ?? incident.status) === "resolved" &&
    input.resolutionNotes !== undefined
  ) {
    assertResolutionNotes(input.resolutionNotes);
  }

  for (const [field, change] of Object.entries(changes)) {
    incident[field] = change.to;
  }

  if (Object.keys(changes).length > 0) {
    const resolved = changes.status?.to === "resolved";
    if (resolved) incident.resolvedAt = new Date();
    incident.activity.push({
      type: resolved ? "incident.resolved" : "incident.updated",
      message: resolved ? "Incident resolved" : "Incident updated",
      createdAt: new Date(),
      changes,
    });
  }

  await incident.save();
  return getIncident(incident._id);
}

export async function deleteIncident(id) {
  const incident = await Incident.findOne({ _id: id, ...scope() });
  if (!incident) {
    throw new ApiError(404, "INCIDENT_NOT_FOUND", "Incident not found");
  }
  await incident.deleteOne();
}

export const incidentQueryLimits = {
  defaultPage: DEFAULT_PAGE,
  defaultLimit: DEFAULT_LIMIT,
  maxLimit: MAX_LIMIT,
};
