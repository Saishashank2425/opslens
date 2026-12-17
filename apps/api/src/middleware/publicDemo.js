import { ApiError } from "../utils/ApiError.js";

export function isPublicDemoDeployment(environment = process.env) {
  return (
    environment.VERCEL === "1" || environment.PUBLIC_DEMO_MODE === "true"
  );
}

export function createPublicDemoGuard(enabled) {
  return (_request, _response, next) => {
    if (enabled) {
      return next(
        new ApiError(
          403,
          "PUBLIC_DEMO_MODE",
          "Operational service and incident endpoints are disabled in public demo mode",
        ),
      );
    }
    return next();
  };
}
