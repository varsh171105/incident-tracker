import { describe, expect, it } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { api, createIncident, incidentPayload } from './helpers.js';

const MISSING_ID = '64b7f0c2a1b2c3d4e5f60718';

describe('GET /api/health', () => {
  it('reports that the API and database are up', async () => {
    const res = await api().get('/api/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });
});

describe('POST /api/incidents', () => {
  it('creates an open incident with a "created" timeline entry', async () => {
    const res = await api()
      .post('/api/incidents')
      .send(incidentPayload({ assignee: 'Arjun' }))
      .expect(201);

    const incident = res.body.data;
    expect(res.headers.location).toBe(`/api/incidents/${incident.id}`);
    expect(incident).toMatchObject({
      title: 'Checkout API returning 502 errors',
      severity: 'critical',
      status: 'open',
      assignee: 'Arjun',
      resolvedAt: null,
    });
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0]).toMatchObject({
      type: 'created',
      toStatus: 'open',
      author: 'Priya',
    });

    // Internal fields stay hidden from API consumers.
    expect(incident).not.toHaveProperty('_id');
    expect(incident).not.toHaveProperty('__v');
    expect(incident).not.toHaveProperty('severityRank');

    // ...and the record really is in MongoDB.
    const stored = await Incident.findById(incident.id);
    expect(stored.severityRank).toBe(0);
  });

  it('trims text and stores an empty assignee as null', async () => {
    const incident = await createIncident({ title: '   Disk almost full   ', assignee: '' });
    expect(incident.title).toBe('Disk almost full');
    expect(incident.assignee).toBeNull();
  });

  it('rejects invalid input and lists every problem', async () => {
    const res = await api()
      .post('/api/incidents')
      .send({ title: 'abc', severity: 'urgent' })
      .expect(400);

    expect(res.body.error.message).toBe('Validation failed');
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(['title', 'description', 'severity', 'service', 'reportedBy']),
    );
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('rejects fields the client is not allowed to set, such as status', async () => {
    const res = await api()
      .post('/api/incidents')
      .send(incidentPayload({ status: 'resolved' }))
      .expect(400);
    expect(res.body.error.details).toEqual([{ field: 'status', message: expect.any(String) }]);
  });

  it('rejects whitespace-only required fields', async () => {
    const res = await api()
      .post('/api/incidents')
      .send(incidentPayload({ service: '    ' }))
      .expect(400);
    expect(res.body.error.details[0].field).toBe('service');
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await api()
      .post('/api/incidents')
      .set('Content-Type', 'application/json')
      .send('{"title": ')
      .expect(400);
    expect(res.body.error.message).toBe('Request body is not valid JSON');
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns the incident with its timeline', async () => {
    const created = await createIncident();
    const res = await api().get(`/api/incidents/${created.id}`).expect(200);
    expect(res.body.data.id).toBe(created.id);
    expect(res.body.data.timeline).toHaveLength(1);
  });

  it('returns 404 for an id that does not exist', async () => {
    const res = await api().get(`/api/incidents/${MISSING_ID}`).expect(404);
    expect(res.body.error.message).toBe('Incident not found');
  });

  it('returns 400 for a malformed id', async () => {
    const res = await api().get('/api/incidents/not-an-id').expect(400);
    expect(res.body.error.details[0]).toEqual({ field: 'id', message: 'Invalid incident id' });
  });
});

describe('PATCH /api/incidents/:id', () => {
  it('updates fields and records the change on the timeline', async () => {
    const created = await createIncident({ severity: 'high' });
    const res = await api()
      .patch(`/api/incidents/${created.id}`)
      .send({ severity: 'critical', assignee: 'Sneha', author: 'Lead' })
      .expect(200);

    const incident = res.body.data;
    expect(incident.severity).toBe('critical');
    expect(incident.assignee).toBe('Sneha');
    const entry = incident.timeline.at(-1);
    expect(entry).toMatchObject({ type: 'updated', author: 'Lead' });
    expect(entry.message).toContain('Severity changed from "high" to "critical"');
    expect(entry.message).toContain('Assignee set to "Sneha"');

    // The derived sort key follows the new severity.
    expect((await Incident.findById(created.id)).severityRank).toBe(0);
  });

  it('does not add a timeline entry when nothing actually changed', async () => {
    const created = await createIncident();
    const res = await api()
      .patch(`/api/incidents/${created.id}`)
      .send({ severity: created.severity })
      .expect(200);
    expect(res.body.data.timeline).toHaveLength(1);
  });

  it('refuses to change status through the generic update route', async () => {
    const created = await createIncident();
    const res = await api()
      .patch(`/api/incidents/${created.id}`)
      .send({ status: 'resolved' })
      .expect(400);
    expect(res.body.error.details[0].field).toBe('status');
  });

  it('requires at least one field', async () => {
    const created = await createIncident();
    const res = await api().patch(`/api/incidents/${created.id}`).send({}).expect(400);
    expect(res.body.error.details[0].message).toBe('Provide at least one field to update');
  });

  it('returns 404 for a missing incident', async () => {
    await api().patch(`/api/incidents/${MISSING_ID}`).send({ severity: 'low' }).expect(404);
  });
});

describe('DELETE /api/incidents/:id', () => {
  it('deletes the incident', async () => {
    const created = await createIncident();
    await api().delete(`/api/incidents/${created.id}`).expect(204);
    await api().get(`/api/incidents/${created.id}`).expect(404);
    expect(await Incident.countDocuments()).toBe(0);
  });

  it('returns 404 when the incident does not exist', async () => {
    await api().delete(`/api/incidents/${MISSING_ID}`).expect(404);
  });
});

describe('unknown routes', () => {
  it('return a JSON 404', async () => {
    const res = await api().get('/api/does-not-exist').expect(404);
    expect(res.body.error.message).toBe('Route not found: GET /api/does-not-exist');
  });
});
