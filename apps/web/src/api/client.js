export class ApiError extends Error {
  constructor(message, status, code, details = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function request(path, options = {}) {
  if (publicDemo && /^\/api\/(services|incidents|dashboard)\b/.test(path)) {
    path = path.replace("/api/", "/api/demo/");
  }
  const signal = options.signal ?? AbortSignal.timeout(30000);
  let response;
  let payload;
  try {
    response = await fetch(path, {
      signal,
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });

    if (response.status === 204) {
      return null;
    }

    payload = await response.json().catch(() => null);
    signal.throwIfAborted();
  } catch (error) {
    if (signal.reason?.name === "TimeoutError") {
      throw new ApiError("The API took too long to respond. Refresh to check the latest state.", 0, "TIMEOUT");
    }
    if (signal.aborted) throw error;
    throw new ApiError("Cannot reach the API. Check your connection and try again.", 0, "NETWORK_ERROR");
  }
  if (response.ok && payload === null) {
    throw new ApiError("Invalid API response. Check the API deployment and routing.", response.status, "INVALID_RESPONSE");
  }
  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message ?? "The request could not be completed",
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.details ?? [],
    );
  }
  return payload;
}

export function queryString(values) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

// Establish the session before mounting any page that requests workspace data.
let publicDemo = false;
let pendingConnection;
export function connectWorkspace() {
  pendingConnection ??= initialize().finally(() => { pendingConnection = null; });
  return pendingConnection;
}

async function initialize() {
  const health = await request("/api/health", { cache: "no-store" });
  publicDemo = health.publicDemo === true;
  if (publicDemo) await request("/api/demo/initialize", { method: "POST" });
  return publicDemo;
}
