import { getDashboardSummary } from "../services/dashboard.service.js";

export async function summary(request, response) {
  response.json({ data: await getDashboardSummary(request.query) });
}
