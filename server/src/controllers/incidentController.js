import * as incidentService from '../services/incidentService.js';

/**
 * HTTP layer for incidents. Each handler reads already-validated input from
 * `req.validated` (see middleware/validate.js), calls the service and sends
 * the result. Errors thrown by the service reach the error handler
 * automatically (Express 5 forwards rejected promises).
 *
 * Successful responses always use the shape { data } (plus pagination for lists).
 */

export async function list(req, res) {
  const result = await incidentService.listIncidents(req.validated.query);
  res.json(result);
}

export async function stats(_req, res) {
  res.json({ data: await incidentService.getStats() });
}

export async function getById(req, res) {
  res.json({ data: await incidentService.getIncidentById(req.validated.params.id) });
}

export async function create(req, res) {
  const incident = await incidentService.createIncident(req.validated.body);
  res.status(201).location(`/api/incidents/${incident.id}`).json({ data: incident });
}

export async function update(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await incidentService.updateIncident(params.id, body) });
}

export async function changeStatus(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await incidentService.changeStatus(params.id, body) });
}

export async function addComment(req, res) {
  const { params, body } = req.validated;
  res.status(201).json({ data: await incidentService.addComment(params.id, body) });
}

export async function remove(req, res) {
  await incidentService.deleteIncident(req.validated.params.id);
  res.status(204).end();
}
