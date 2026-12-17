import { queryString, request } from "./client.js";

export function listIncidents(filters = {}) {
  return request(`/api/incidents${queryString(filters)}`);
}

export async function createIncident(values) {
  const result = await request("/api/incidents", {
    method: "POST",
    body: JSON.stringify(values),
  });
  return { ...result.data, isDuplicate: result.isDuplicate };
}

export async function getIncident(id) {
  return (await request(`/api/incidents/${id}`)).data;
}

export async function getIncidentTimeline(id) {
  return (await request(`/api/incidents/${id}/timeline`)).data;
}

export async function explainIncident(id) {
  return (await request(`/api/incidents/${id}/assistant`, {
    method: "POST",
  })).data;
}

export async function updateIncident(id, values) {
  return (await request(`/api/incidents/${id}`, {
    method: "PATCH",
    body: JSON.stringify(values),
  })).data;
}

export function deleteIncident(id) {
  return request(`/api/incidents/${id}`, { method: "DELETE" });
}
