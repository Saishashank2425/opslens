export function getIncidentAssistantConfig(environment = process.env) {
  const timeoutMs = Number(environment.GEMINI_TIMEOUT_MS ?? 15000);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1000 || timeoutMs > 30000) {
    throw new Error(
      "GEMINI_TIMEOUT_MS must be an integer between 1000 and 30000",
    );
  }

  return {
    geminiApiKey: environment.GEMINI_API_KEY ?? "",
    geminiModel: environment.GEMINI_MODEL ?? "gemini-2.5-flash",
    geminiTimeoutMs: timeoutMs,
  };
}
