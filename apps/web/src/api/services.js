import { request } from "./client.js";

export async function listServices() {
  return (await request("/api/services")).data;
}

export async function createService(values) {
  return (await request("/api/services", {
    method: "POST",
    body: JSON.stringify(values),
  })).data;
}

export async function updateService(id, values) {
  return (await request(`/api/services/${id}`, {
    method: "PATCH",
    body: JSON.stringify(values),
  })).data;
}

export function deleteService(id) {
  return request(`/api/services/${id}`, { method: "DELETE" });
}

export async function getBlastRadius(id) {
  return (await request(`/api/services/${id}/blast-radius`)).data;
}
