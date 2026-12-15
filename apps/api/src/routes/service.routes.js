import { Router } from "express";
import * as serviceController from "../controllers/service.controller.js";
import { validate } from "../middleware/validate.js";
import {
  createServiceRules,
  serviceIdParam,
  updateServiceRules,
} from "../validation/service.validation.js";

const router = Router();

router.get("/", serviceController.list);
router.post("/", createServiceRules, validate, serviceController.create);
router.get("/:id/blast-radius", serviceIdParam, validate, serviceController.blastRadius);
router.get("/:id", serviceIdParam, validate, serviceController.get);
router.patch(
  "/:id",
  serviceIdParam,
  updateServiceRules,
  validate,
  serviceController.update,
);
router.delete("/:id", serviceIdParam, validate, serviceController.remove);

export default router;
