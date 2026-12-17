import * as incidentService from "../services/incident.service.js";
import { explainIncident } from "../services/incidentAssistant.service.js";
import { getIncidentAssistantConfig } from "../config/incidentAssistant.js";

export async function list(request, response) {
  response.json(await incidentService.listIncidents(request.query));
}

export async function create(request, response) {
  const result = await incidentService.createIncident(request.body);
  response.status(result.isDuplicate ? 200 : 201).json({
    data: result.incident,
    isDuplicate: result.isDuplicate,
  });
}

export async function get(request, response) {
  response.json({ data: await incidentService.getIncident(request.params.id) });
}

export async function timeline(request, response) {
  response.json({
    data: await incidentService.getIncidentTimeline(request.params.id),
  });
}

export async function update(request, response) {
  response.json({
    data: await incidentService.updateIncident(request.params.id, request.body),
  });
}

export async function remove(request, response) {
  await incidentService.deleteIncident(request.params.id);
  response.status(204).end();
}

export async function explain(request, response) {
  response.json({
    data: await explainIncident(
      request.params.id,
      getIncidentAssistantConfig(),
    ),
  });
}
