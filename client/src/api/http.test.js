import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, request } from './http.js';

const jsonResponse = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('request', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends JSON and returns the parsed body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(201, { data: { id: '1' } }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await request('/api/incidents', { method: 'POST', body: { title: 'x' } });

    expect(result).toEqual({ data: { id: '1' } });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url.pathname).toBe('/api/incidents');
    expect(options.method).toBe('POST');
    expect(options.headers['Content-Type']).toBe('application/json');
    expect(options.body).toBe('{"title":"x"}');
  });

  it('adds query parameters and skips empty ones', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await request('/api/incidents', {
      query: { status: 'open', search: '', severity: undefined, page: 2 },
    });

    expect(fetchMock.mock.calls[0][0].search).toBe('?status=open&page=2');
  });

  it('turns an API error response into an ApiError with field errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(400, {
          error: {
            message: 'Validation failed',
            details: [{ field: 'title', message: 'Title is required' }],
          },
        }),
      ),
    );

    const error = await request('/api/incidents').catch((err) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('Validation failed');
    expect(error.fieldErrors).toEqual({ title: 'Title is required' });
  });

  it('explains a non-JSON server failure, e.g. the API being down behind the proxy', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('Bad Gateway', { status: 502 })));

    const error = await request('/api/incidents').catch((err) => err);

    expect(error.status).toBe(502);
    expect(error.message).toMatch(/server is not responding/);
  });

  it('reports a network failure as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await request('/api/incidents').catch((err) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toMatch(/Cannot reach the server/);
  });

  it('returns null for 204 No Content', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    expect(await request('/api/incidents/1', { method: 'DELETE' })).toBeNull();
  });
});
