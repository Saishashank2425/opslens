import { body, param } from "express-validator";
import { isValidServiceId } from "../services/service.service.js";

export const serviceIdParam = [
  param("id").custom(isValidServiceId).withMessage("Must be a valid service ID"),
];

export const createServiceRules = [
  body("name").isString().trim().isLength({ min: 1, max: 100 }),
  body("description").optional().isString().isLength({ max: 500 }),
  body("team").optional().isString().isLength({ max: 100 }),
  body("dependencies").optional().isArray({ max: 50 }),
  body("dependencies.*").optional().isMongoId(),
];

export const updateServiceRules = [
  body().isObject().notEmpty(),
  body("name").optional().isString().trim().isLength({ min: 1, max: 100 }),
  body("description").optional().isString().isLength({ max: 500 }),
  body("team").optional().isString().isLength({ max: 100 }),
  body("dependencies").optional().isArray({ max: 50 }),
  body("dependencies.*").optional().isMongoId(),
  body("slug").not().exists().withMessage("Slug cannot be set directly"),
];
