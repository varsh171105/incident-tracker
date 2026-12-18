import { describe, expect, it } from 'vitest';
import { api, createIncident, moveThrough } from './helpers.js';

const statusUrl = (id) => `/api/incidents/${id}/status`;

describe('PATCH /api/incidents/:id/status', () => {
  it('moves an incident forward and records who did it', async () => {
    const { id } = await createIncident();
    const res = await api()
      .patch(statusUrl(id))
      .send({ status: 'investigating', note: 'Looking at gateway logs', author: 'Arjun' })
      .expect(200);

    expect(res.body.data.status).toBe('investigating');
    expect(res.body.data.timeline.at(-1)).toMatchObject({
      type: 'status_change',
      fromStatus: 'open',
      toStatus: 'investigating',
      message: 'Looking at gateway logs',
      author: 'Arjun',
    });
  });

  it('uses "Anonymous" when no author is given', async () => {
    const { id } = await createIncident();
    const res = await api().patch(statusUrl(id)).send({ status: 'investigating' }).expect(200);
    expect(res.body.data.timeline.at(-1).author).toBe('Anonymous');
  });

  it('follows the full lifecycle to resolved and stores the resolution', async () => {
    const { id } = await createIncident();
    await moveThrough(id, ['investigating', 'identified', 'monitoring']);

    const res = await api()
      .patch(statusUrl(id))
      .send({ status: 'resolved', note: 'Rolled back release 2.14.0' })
      .expect(200);

    const incident = res.body.data;
    expect(incident.status).toBe('resolved');
    expect(incident.resolutionNote).toBe('Rolled back release 2.14.0');
    expect(new Date(incident.resolvedAt).getTime()).toBeLessThanOrEqual(Date.now());
    expect(incident.timeline.map((e) => e.toStatus)).toEqual([
      'open',
      'investigating',
      'identified',
      'monitoring',
      'resolved',
    ]);
  });

  it('rejects a transition the workflow does not allow with 409', async () => {
    const { id } = await createIncident();
    const res = await api().patch(statusUrl(id)).send({ status: 'monitoring' }).expect(409);
    expect(res.body.error.message).toContain('Cannot change status from "open" to "monitoring"');
    expect(res.body.error.message).toContain('Allowed next statuses: investigating, resolved');
  });

  it('rejects "changing" to the current status', async () => {
    const { id } = await createIncident();
    await api().patch(statusUrl(id)).send({ status: 'open' }).expect(409);
  });

  it('requires a resolution note to resolve', async () => {
    const { id } = await createIncident();
    const res = await api().patch(statusUrl(id)).send({ status: 'resolved' }).expect(400);
    expect(res.body.error.details).toEqual([
      { field: 'note', message: 'A resolution note is required when resolving an incident' },
    ]);
  });

  it('treats a whitespace-only resolution note as missing', async () => {
    const { id } = await createIncident();
    await api().patch(statusUrl(id)).send({ status: 'resolved', note: '   ' }).expect(400);
  });

  it('rejects an unknown status', async () => {
    const { id } = await createIncident();
    const res = await api().patch(statusUrl(id)).send({ status: 'closed' }).expect(400);
    expect(res.body.error.details[0].field).toBe('status');
  });

  it('re-opening a resolved incident clears the old resolution', async () => {
    const { id } = await createIncident();
    await moveThrough(id, ['resolved']);

    const res = await api()
      .patch(statusUrl(id))
      .send({ status: 'open', note: 'Errors are back' })
      .expect(200);
    expect(res.body.data).toMatchObject({ status: 'open', resolvedAt: null, resolutionNote: null });
  });

  it('a resolved incident can only be re-opened', async () => {
    const { id } = await createIncident();
    await moveThrough(id, ['resolved']);
    await api().patch(statusUrl(id)).send({ status: 'monitoring' }).expect(409);
  });
});

describe('POST /api/incidents/:id/comments', () => {
  it('adds a comment to the timeline', async () => {
    const { id } = await createIncident();
    const res = await api()
      .post(`/api/incidents/${id}/comments`)
      .send({ message: '  Customer support notified  ', author: 'Kavya' })
      .expect(201);

    expect(res.body.data.timeline.at(-1)).toMatchObject({
      type: 'comment',
      message: 'Customer support notified',
      author: 'Kavya',
    });
    expect(res.body.data.status).toBe('open'); // comments never change status
  });

  it('rejects an empty comment', async () => {
    const { id } = await createIncident();
    const res = await api()
      .post(`/api/incidents/${id}/comments`)
      .send({ message: '  ' })
      .expect(400);
    expect(res.body.error.details[0].field).toBe('message');
  });

  it('returns 404 for a missing incident', async () => {
    await api()
      .post('/api/incidents/64b7f0c2a1b2c3d4e5f60718/comments')
      .send({ message: 'hello' })
      .expect(404);
  });
});
