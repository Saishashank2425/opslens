import * as serviceService from "../services/service.service.js";

export async function list(_request, response) {
  response.json({ data: await serviceService.listServices() });
}

export async function create(request, response) {
  const service = await serviceService.createService(request.body);
  response.status(201).json({ data: service });
}

export async function get(request, response) {
  response.json({ data: await serviceService.getService(request.params.id) });
}

export async function update(request, response) {
  response.json({
    data: await serviceService.updateService(request.params.id, request.body),
  });
}

export async function remove(request, response) {
  await serviceService.deleteService(request.params.id);
  response.status(204).end();
}

export async function blastRadius(request, response) {
  response.json({ data: await serviceService.getBlastRadius(request.params.id) });
}
