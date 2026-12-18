import { useCallback, useEffect, useState } from 'react';

/**
 * Loads data when the component mounts and whenever `deps` change.
 *
 * - Each load gets an AbortSignal; when deps change (e.g. the user types in the
 *   search box) the previous request is cancelled, so an older, slower response
 *   can never overwrite a newer one.
 * - Old data stays visible while new data loads, which avoids flicker.
 * - `loading` is derived rather than stored: each result remembers which
 *   request (`key`) it belongs to, and we are loading whenever the latest
 *   result is for an older key.
 *
 * @param {(signal: AbortSignal) => Promise<T>} loader
 * @param {Array<string | number>} deps values that should trigger a reload
 * @template T
 */
export function useApi(loader, deps) {
  const [reloadCount, setReloadCount] = useState(0);
  const key = JSON.stringify([...deps, reloadCount]);
  const [result, setResult] = useState({ key: null, data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();

    loader(controller.signal)
      .then((data) => setResult({ key, data, error: null }))
      .catch((error) => {
        if (error.name === 'AbortError') return;
        setResult((previous) => ({ key, data: previous.data, error }));
      });

    return () => controller.abort();
    // `loader` is a new function on every render; `key` says when to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  /** Replace the data directly, e.g. with the incident returned by a PATCH. */
  const setData = useCallback((data) => setResult((previous) => ({ ...previous, data })), []);

  const loading = result.key !== key;
  return { data: result.data, error: loading ? null : result.error, loading, reload, setData };
}
