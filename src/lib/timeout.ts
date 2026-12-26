/**
 * fetch with a deadline that also honors the caller's own abort signal. A timeout rejects as
 * AbortError so supabase-js does not retry it.
 */
export function timeoutFetch(timeoutMs: number, send: typeof fetch = fetch): typeof fetch {
  return (input, init) => {
    const controller = new AbortController();
    const caller = init?.signal;
    const abortFromCaller = () => controller.abort(caller?.reason);
    if (caller?.aborted) abortFromCaller();
    else caller?.addEventListener('abort', abortFromCaller, { once: true });
    const deadline = AbortSignal.timeout(timeoutMs);
    deadline.addEventListener(
      'abort',
      () => controller.abort(new DOMException('Request timed out', 'AbortError')),
      { once: true }
    );
    return send(input, { ...init, signal: controller.signal });
  };
}
