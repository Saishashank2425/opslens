import { Router } from "express";
import * as demoController from "../controllers/demo.controller.js";
import { validate } from "../middleware/validate.js";
import {
  demoActionParams,
  demoIncidentParam,
  remediationDecisionRules,
  remediationVerificationRules,
  simulateFailureRules,
} from "../validation/demo.validation.js";

const router = Router();

router.get("/", demoController.getWorkspace);
router.post("/initialize", demoController.initialize);
router.post(
  "/failures",
  simulateFailureRules,
  validate,
  demoController.simulateFailure,
);
router.post(
  "/incidents/:incidentId/duplicates",
  demoIncidentParam,
  validate,
  demoController.duplicateAlert,
);
router.post("/reset", demoController.reset);
router.post(
  "/incidents/:incidentId/remediation",
  demoIncidentParam,
  validate,
  demoController.recommend,
);
router.post(
  "/incidents/:incidentId/remediation/:actionId/decision",
  demoActionParams,
  remediationDecisionRules,
  validate,
  demoController.decide,
);
router.post(
  "/incidents/:incidentId/remediation/:actionId/execute",
  demoActionParams,
  validate,
  demoController.execute,
);
router.post(
  "/incidents/:incidentId/remediation/:actionId/verify",
  demoActionParams,
  remediationVerificationRules,
  validate,
  demoController.verify,
);

export default router;
