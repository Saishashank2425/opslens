import { createHash } from "node:crypto";
import { ApiError } from "../utils/ApiError.js";

const ALLOWED_TRANSITIONS = {
  open: ["investigating", "resolved"],
  investigating: ["resolved"],
  resolved: [],
};

function normalizeText(value) {
  return value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeFingerprint(value) {
  return value.normalize("NFKC").trim().toLowerCase();
}

export function deriveFingerprint(title) {
  return createHash("sha256").update(normalizeText(title)).digest("hex");
}

export function assertResolutionNotes(notes) {
  if (typeof notes !== "string" || !notes.trim()) {
    throw new ApiError(
      400,
      "RESOLUTION_NOTES_REQUIRED",
      "Resolution notes are required to resolve an incident",
    );
  }
}

export function assertStatusTransition(currentStatus, nextStatus, notes) {
  if (!ALLOWED_TRANSITIONS[currentStatus].includes(nextStatus)) {
    throw new ApiError(
      400,
      "INVALID_STATUS_TRANSITION",
      `Cannot transition an incident from ${currentStatus} to ${nextStatus}`,
    );
  }
  if (nextStatus === "resolved") {
    assertResolutionNotes(notes);
  }
}
