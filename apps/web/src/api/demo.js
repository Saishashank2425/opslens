import { request } from "./client.js";

export async function getDemoWorkspace() {
  return (await request("/api/demo")).data;
}

export async function initializeDemoWorkspace() {
  return (await request("/api/demo/initialize", { method: "POST" })).data;
}

export async function simulateDemoFailure(scenario) {
  return (await request("/api/demo/failures", {
    method: "POST",
    body: JSON.stringify({ scenario }),
  })).data;
}

export async function simulateDuplicateAlert(incidentId) {
  return (
    await request(`/api/demo/incidents/${incidentId}/duplicates`, {
      method: "POST",
    })
  ).data;
}

export async function resetDemoWorkspace() {
  return (await request("/api/demo/reset", { method: "POST" })).data;
}

export async function recommendRemediation(incidentId) {
  return (
    await request(`/api/demo/incidents/${incidentId}/remediation`, {
      method: "POST",
    })
  ).data;
}

export async function decideRemediation(incidentId, actionId, decision) {
  return (
    await request(
      `/api/demo/incidents/${incidentId}/remediation/${actionId}/decision`,
      {
        method: "POST",
        body: JSON.stringify({ decision }),
      },
    )
  ).data;
}

export async function executeRemediation(incidentId, actionId) {
  return (
    await request(
      `/api/demo/incidents/${incidentId}/remediation/${actionId}/execute`,
      { method: "POST" },
    )
  ).data;
}

export async function verifyRemediation(incidentId, actionId, result) {
  return (
    await request(
      `/api/demo/incidents/${incidentId}/remediation/${actionId}/verify`,
      {
        method: "POST",
        body: JSON.stringify({ result }),
      },
    )
  ).data;
}
