import { Router } from "express";
import * as incidentController from "../controllers/incident.controller.js";
import { validate } from "../middleware/validate.js";
import { incidentAssistantRateLimit } from "../middleware/rateLimit.js";
import {
  createIncidentRules,
  incidentIdParam,
  listIncidentRules,
  updateIncidentRules,
} from "../validation/incident.validation.js";

const router = Router();

router.get("/", listIncidentRules, validate, incidentController.list);
router.post("/", createIncidentRules, validate, incidentController.create);
router.get(
  "/:id/timeline",
  incidentIdParam,
  validate,
  incidentController.timeline,
);
router.post(
  "/:id/assistant",
  incidentIdParam,
  validate,
  incidentAssistantRateLimit,
  incidentController.explain,
);
router.get("/:id", incidentIdParam, validate, incidentController.get);
router.patch(
  "/:id",
  incidentIdParam,
  updateIncidentRules,
  validate,
  incidentController.update,
);
router.delete("/:id", incidentIdParam, validate, incidentController.remove);

export default router;
