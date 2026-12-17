import { body, param } from "express-validator";
import { demoScenarioIds } from "../services/demo.service.js";
import { isValidServiceId } from "../services/service.service.js";

export const demoIncidentParam = [
  param("incidentId")
    .custom(isValidServiceId)
    .withMessage("Must be a valid incident ID"),
];

export const demoActionParams = [
  ...demoIncidentParam,
  param("actionId")
    .custom(isValidServiceId)
    .withMessage("Must be a valid remediation ID"),
];

export const simulateFailureRules = [
  body("scenario").isIn(demoScenarioIds),
  body().custom((value) =>
    Object.keys(value).every((key) => key === "scenario"),
  ),
];

export const remediationDecisionRules = [
  body("decision").isIn(["approve", "reject"]),
  body().custom((value) =>
    Object.keys(value).every((key) => key === "decision"),
  ),
];

export const remediationVerificationRules = [
  body("result").isIn(["healthy", "unhealthy"]),
  body().custom((value) =>
    Object.keys(value).every((key) => key === "result"),
  ),
];
