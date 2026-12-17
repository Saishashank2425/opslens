import * as demoService from "../services/demo.service.js";
import * as remediationService from "../services/remediation.service.js";

export async function getWorkspace(_request, response) {
  response.json({ data: await demoService.getDemoWorkspace() });
}

export async function initialize(_request, response) {
  response.status(201).json({
    data: await demoService.initializeDemoWorkspace(),
  });
}

export async function simulateFailure(request, response) {
  response.status(201).json({
    data: await demoService.simulateDemoFailure(request.body.scenario),
  });
}

export async function duplicateAlert(request, response) {
  response.json({
    data: await demoService.simulateDuplicateAlert(request.params.incidentId),
  });
}

export async function reset(_request, response) {
  response.json({ data: await demoService.resetDemoWorkspace() });
}

export async function recommend(request, response) {
  response.status(201).json({
    data: await remediationService.recommendRemediation(
      request.params.incidentId,
    ),
  });
}

export async function decide(request, response) {
  response.json({
    data: await remediationService.decideRemediation(
      request.params.incidentId,
      request.params.actionId,
      request.body.decision,
    ),
  });
}

export async function execute(request, response) {
  response.json({
    data: await remediationService.executeRemediation(
      request.params.incidentId,
      request.params.actionId,
    ),
  });
}

export async function verify(request, response) {
  response.json({
    data: await remediationService.verifyRemediation(
      request.params.incidentId,
      request.params.actionId,
      request.body.result,
    ),
  });
}
