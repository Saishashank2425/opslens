import { validationResult } from "express-validator";
import { ApiError } from "../utils/ApiError.js";

export function validate(request, _response, next) {
  const result = validationResult(request);
  if (!result.isEmpty()) {
    const details = result.array().map(({ path, msg }) => ({
      field: path,
      message: msg,
    }));
    return next(
      new ApiError(400, "VALIDATION_ERROR", "Request validation failed", details),
    );
  }
  next();
}
