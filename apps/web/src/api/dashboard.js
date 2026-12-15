import { queryString, request } from "./client.js";

export async function getDashboardSummary(window = {}) {
  return (
    await request(`/api/dashboard/summary${queryString(window)}`)
  ).data;
}
