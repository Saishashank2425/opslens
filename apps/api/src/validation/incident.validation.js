import { body, param, query } from "express-validator";
import { incidentQueryLimits } from "../services/incident.service.js";
import { isValidServiceId } from "../services/service.service.js";

const incidentIdParam = [
  param("id").custom(isValidServiceId).withMessage("Must be a valid incident ID"),
];

const allowedUpdateFields = new Set([
  "title",
  "description",
  "severity",
  "status",
  "rootCause",
  "resolutionNotes",
]);

export const listIncidentRules = [
  query("status").optional().isIn(["open", "investigating", "resolved"]),
  query("severity").optional().isIn(["low", "medium", "high", "critical"]),
  query("serviceId").optional().custom(isValidServiceId),
  query("q").optional().isString().isLength({ min: 1, max: 100 }),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: incidentQueryLimits.maxLimit })
    .toInt(),
  query("from").optional().isISO8601(),
  query("to").optional().isISO8601(),
  query().custom((values) => {
    if (values.from && values.to && new Date(values.from) >= new Date(values.to)) {
      throw new Error("from must be earlier than to");
    }
    return true;
  }),
];

export const createIncidentRules = [
  body("serviceId").custom(isValidServiceId),
  body("title").isString().trim().isLength({ min: 1, max: 200 }),
  body("description").optional().isString().trim().isLength({ max: 5000 }),
  body("severity").isIn(["low", "medium", "high", "critical"]),
  body("fingerprint").optional().isString().trim().isLength({ min: 1, max: 256 }),
  body().custom((value) =>
    Object.keys(value).every((key) =>
      ["serviceId", "title", "description", "severity", "fingerprint"].includes(
        key,
      ),
    ),
  ),
];

export const updateIncidentRules = [
  body().isObject().notEmpty(),
  body().custom((value) =>
    Object.keys(value).every((key) => allowedUpdateFields.has(key)),
  ),
  body("title").optional().isString().trim().isLength({ min: 1, max: 200 }),
  body("description").optional().isString().trim().isLength({ max: 5000 }),
  body("severity").optional().isIn(["low", "medium", "high", "critical"]),
  body("status").optional().isIn(["open", "investigating", "resolved"]),
  body("rootCause").optional().isString().trim().isLength({ max: 5000 }),
  body("resolutionNotes").optional().isString().trim().isLength({ max: 5000 }),
];

export { incidentIdParam };
