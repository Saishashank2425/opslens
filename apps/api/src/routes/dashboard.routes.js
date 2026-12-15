import { Router } from "express";
import { summary } from "../controllers/dashboard.controller.js";
import { validate } from "../middleware/validate.js";
import { query } from "express-validator";

const router = Router();

router.get(
  "/summary",
  query("from").optional().isISO8601(),
  query("to").optional().isISO8601(),
  query().custom((values) => {
    if (values.from && values.to && new Date(values.from) >= new Date(values.to)) {
      throw new Error("from must be earlier than to");
    }
    return true;
  }),
  validate,
  summary,
);

export default router;
