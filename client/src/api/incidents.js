import { request } from './http.js';

/**
 * One function per API endpoint. Components call these instead of building
 * URLs themselves, so the API surface is documented in a single file.
 */

const BASE = '/api/incidents';

/** @returns {Promise<{ data: object[], pagination: object }>} */
export function listIncidents(filters = {}, { signal } = {}) {
  return request(BASE, { query: filters, signal });
}

export async function getIncidentStats({ signal } = {}) {
  return (await request(`${BASE}/stats`, { signal })).data;
}

export async function getIncident(id, { signal } = {}) {
  return (await request(`${BASE}/${id}`, { signal })).data;
}

export async function createIncident(incident) {
  return (await request(BASE, { method: 'POST', body: incident })).data;
}

export async function updateIncident(id, changes) {
  return (await request(`${BASE}/${id}`, { method: 'PATCH', body: changes })).data;
}

export async function changeIncidentStatus(id, { status, note, author }) {
  return (
    await request(`${BASE}/${id}/status`, { method: 'PATCH', body: { status, note, author } })
  ).data;
}

export async function addComment(id, { message, author }) {
  return (await request(`${BASE}/${id}/comments`, { method: 'POST', body: { message, author } }))
    .data;
}

export function deleteIncident(id) {
  return request(`${BASE}/${id}`, { method: 'DELETE' });
}
