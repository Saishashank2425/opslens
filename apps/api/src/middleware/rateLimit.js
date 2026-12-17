import { ApiError } from "../utils/ApiError.js";

export function createRateLimiter({
  limit = 6,
  demo = false,
  windowMs = 60_000,
  maxClients = 1000,
} = {}) {
  const requestsByClient = new Map();

  return function rateLimit(request, _response, next) {
    const now = Date.now();
    for (const [client, state] of requestsByClient) {
      if (now - state.windowStart >= windowMs) requestsByClient.delete(client);
    }

    const client = request.ip ?? request.socket.remoteAddress ?? "unknown";
    let state = requestsByClient.get(client);
    if (!state && requestsByClient.size >= maxClients) {
      return next(
        new ApiError(
          429,
          demo ? "DEMO_RATE_LIMITED" : "ASSISTANT_RATE_LIMITED",
          demo ? "Demo busy. Retry in a minute." : "Incident assistant is temporarily busy; try again shortly",
        ),
      );
    }
    if (!state) {
      state = { windowStart: now, count: 0 };
      requestsByClient.set(client, state);
    }
    if (state.count >= limit) {
      return next(
        new ApiError(
          429,
          demo ? "DEMO_RATE_LIMITED" : "ASSISTANT_RATE_LIMITED",
          demo ? "Demo busy. Retry in a minute." : "Incident assistant request limit reached; try again shortly",
        ),
      );
    }

    state.count += 1;
    next();
  };
}

export const incidentAssistantRateLimit = createRateLimiter();
