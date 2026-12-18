/**
 * Small wrapper around fetch() used by every API call.
 * It builds the URL, sends/parses JSON and turns every failure into an
 * ApiError with a message that can be shown to the user as-is.
 */

const BASE_URL = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  /**
   * @param {string} message user-facing message
   * @param {{ status?: number, details?: Array<{ field: string, message: string }> }} [info]
   */
  constructor(message, { status = 0, details = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 means the server could not be reached
    this.details = details;
  }

  /** Server validation problems as { fieldName: message }, for showing next to inputs. */
  get fieldErrors() {
    return Object.fromEntries(this.details.map(({ field, message }) => [field, message]));
  }
}

/**
 * @param {string} path e.g. "/api/incidents"
 * @param {{ method?: string, body?: object, query?: object, signal?: AbortSignal }} [options]
 * @returns {Promise<any>} parsed JSON body, or null for 204 No Content
 */
export async function request(path, { method = 'GET', body, query, signal } = {}) {
  const url = new URL(`${BASE_URL}${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error; // request cancelled on purpose
    throw new ApiError('Cannot reach the server. Check that the API is running, then try again.');
  }

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    // No JSON error body means the response did not come from our API
    // (e.g. the dev proxy answering 502 because the API is down).
    const fallback =
      response.status >= 500
        ? `The server is not responding (HTTP ${response.status}). Check that the API is running, then try again.`
        : `Request failed (HTTP ${response.status})`;
    throw new ApiError(payload?.error?.message ?? fallback, {
      status: response.status,
      details: payload?.error?.details ?? [],
    });
  }
  return payload;
}
