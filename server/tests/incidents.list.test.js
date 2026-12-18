import { describe, expect, it } from 'vitest';
import { Incident } from '../src/models/Incident.js';
import { api, createIncident, moveThrough } from './helpers.js';

const titles = (res) => res.body.data.map((incident) => incident.title);

describe('GET /api/incidents', () => {
  it('returns a page of incidents without timelines, newest first', async () => {
    await createIncident({ title: 'First incident' });
    await createIncident({ title: 'Second incident' });

    const res = await api().get('/api/incidents').expect(200);
    expect(titles(res)).toEqual(['Second incident', 'First incident']);
    expect(res.body.data[0]).not.toHaveProperty('timeline');
    expect(res.body.pagination).toEqual({ page: 1, limit: 10, total: 2, totalPages: 1 });
  });

  it('paginates', async () => {
    for (let i = 1; i <= 5; i += 1) await createIncident({ title: `Incident number ${i}` });

    const res = await api().get('/api/incidents?page=2&limit=2&sort=oldest').expect(200);
    expect(titles(res)).toEqual(['Incident number 3', 'Incident number 4']);
    expect(res.body.pagination).toEqual({ page: 2, limit: 2, total: 5, totalPages: 3 });
  });

  it('filters by status, severity and the "active" shortcut', async () => {
    const fixed = await createIncident({ title: 'Already fixed', severity: 'low' });
    await moveThrough(fixed.id, ['resolved']);
    await createIncident({ title: 'Still broken', severity: 'high' });

    expect(titles(await api().get('/api/incidents?status=resolved'))).toEqual(['Already fixed']);
    expect(titles(await api().get('/api/incidents?status=active'))).toEqual(['Still broken']);
    expect(titles(await api().get('/api/incidents?severity=low'))).toEqual(['Already fixed']);
  });

  it('searches title, description and service, case-insensitively', async () => {
    await createIncident({ title: 'Login page is down', service: 'auth-service' });
    await createIncident({
      title: 'Emails delayed',
      description: 'SMTP relay queue is growing fast',
    });
    await createIncident({ title: 'Unrelated problem', service: 'billing' });

    expect(titles(await api().get('/api/incidents?search=LOGIN'))).toEqual(['Login page is down']);
    expect(titles(await api().get('/api/incidents?search=smtp'))).toEqual(['Emails delayed']);
    expect(titles(await api().get('/api/incidents?search=auth-serv'))).toEqual([
      'Login page is down',
    ]);
  });

  it('treats regex characters in search text literally', async () => {
    await createIncident({ title: 'Error (500) on /orders' });
    await createIncident({ title: 'Error 500 on /payments' });

    const res = await api().get('/api/incidents').query({ search: '(500)' }).expect(200);
    expect(titles(res)).toEqual(['Error (500) on /orders']);
    await api().get('/api/incidents').query({ search: '.*[' }).expect(200);
  });

  it('sorts by severity, most urgent first', async () => {
    await createIncident({ title: 'Low thing', severity: 'low' });
    await createIncident({ title: 'Critical thing', severity: 'critical' });
    await createIncident({ title: 'Medium thing', severity: 'medium' });

    const res = await api().get('/api/incidents?sort=severity').expect(200);
    expect(titles(res)).toEqual(['Critical thing', 'Medium thing', 'Low thing']);
  });

  it('filters by service, case-insensitively', async () => {
    await createIncident({ title: 'Payments down', service: 'payments-api' });
    await createIncident({ title: 'Auth flapping', service: 'auth-service' });
    await createIncident({ title: 'Billing slow', service: 'billing-api' });

    expect(titles(await api().get('/api/incidents?service=payments-api'))).toEqual([
      'Payments down',
    ]);
    expect(titles(await api().get('/api/incidents?service=PAYMENTS-API'))).toEqual([
      'Payments down',
    ]);
    expect(titles(await api().get('/api/incidents?service=billing'))).toEqual([]);
  });

  it('rejects invalid query parameters', async () => {
    const res = await api()
      .get('/api/incidents?status=closed&page=0&limit=1000&sort=random')
      .expect(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['status', 'page', 'limit', 'sort']));
  });

  it('rejects a repeated parameter instead of passing an array to MongoDB', async () => {
    await api().get('/api/incidents?status=open&status=resolved').expect(400);
  });
});

describe('GET /api/incidents/stats', () => {
  it('returns zeros for an empty database', async () => {
    const res = await api().get('/api/incidents/stats').expect(200);
    expect(res.body.data).toEqual({
      total: 0,
      active: 0,
      resolved: 0,
      byStatus: { open: 0, investigating: 0, identified: 0, monitoring: 0, resolved: 0 },
      activeBySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
      meanTimeToResolveMinutes: null,
    });
  });

  it('counts incidents and computes mean time to resolve', async () => {
    const a = await createIncident({ severity: 'critical' });
    const b = await createIncident({ severity: 'critical' });
    await createIncident({ severity: 'low' });
    const c = await createIncident({ severity: 'high' });
    await moveThrough(c.id, ['investigating']);

    await moveThrough(a.id, ['resolved']);
    await moveThrough(b.id, ['resolved']);
    // Pretend they were resolved 30 and 90 minutes after being reported.
    const resolveAfterMinutes = async (id, minutes) => {
      const { createdAt } = await Incident.findById(id);
      const resolvedAt = new Date(createdAt.getTime() + minutes * 60_000);
      await Incident.updateOne({ _id: id }, { resolvedAt });
    };
    await resolveAfterMinutes(a.id, 30);
    await resolveAfterMinutes(b.id, 90);

    const res = await api().get('/api/incidents/stats').expect(200);
    expect(res.body.data).toEqual({
      total: 4,
      active: 2,
      resolved: 2,
      byStatus: { open: 1, investigating: 1, identified: 0, monitoring: 0, resolved: 2 },
      activeBySeverity: { critical: 0, high: 1, medium: 0, low: 1 },
      meanTimeToResolveMinutes: 60,
    });
  });
});
