export function errorHandler(error, _request, response, _next) {
  const status = Number.isInteger(error.status) ? error.status : 500;
  const code = error.code ?? (status === 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR");
  const message =
    status === 500 ? "An unexpected error occurred" : error.message;

  if (status === 500) {
    console.error("Unhandled API error:", error.name, error.code ?? "");
  }

  response.status(status).json({
    error: {
      code,
      message,
      details: error.details ?? [],
    },
  });
}
