import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();
export const api = () => request(app);

/** A valid create-incident payload; override any field per test. */
export function incidentPayload(overrides = {}) {
  return {
    title: 'Checkout API returning 502 errors',
    description: 'Customers cannot pay; /checkout returns 502 for 40% of requests.',
    severity: 'critical',
    service: 'payments-api',
    reportedBy: 'Priya',
    ...overrides,
  };
}

/** Creates an incident through the API and returns the response body's data. */
export async function createIncident(overrides = {}) {
  const res = await api().post('/api/incidents').send(incidentPayload(overrides)).expect(201);
  return res.body.data;
}

/** Moves an incident through several statuses in order. */
export async function moveThrough(id, statuses) {
  let incident;
  for (const status of statuses) {
    const body = status === 'resolved' ? { status, note: 'Fixed' } : { status };
    const res = await api().patch(`/api/incidents/${id}/status`).send(body).expect(200);
    incident = res.body.data;
  }
  return incident;
}
