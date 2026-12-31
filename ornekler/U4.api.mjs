// Her örneği tek bir kullanıcı ve tek bir API için oluşturun.
export function cachedJSON(request, ttl, now = Date.now, limit = 32, timeout = 10000) {
  if (!Number.isSafeInteger(ttl) || ttl <= 0 ||
      !Number.isSafeInteger(timeout) || timeout <= 0 || timeout > 2147483647 ||
      !Number.isSafeInteger(limit) || limit <= 0) throw new RangeError("Sınır");
  const cache = new Map();
  const pending = new Map();
  return async function get(url) {
    const hit = cache.get(url);
    if (hit && now() < hit.until) return structuredClone(hit.value);
    if (!pending.has(url)) {
      const job = Promise.resolve().then(async () => {
        const controller = new AbortController();
        const { signal } = controller;
        const timer = setTimeout(() => {
          controller.abort(new DOMException("İstek zaman aşımı", "TimeoutError"));
        }, timeout);
        async function read() {
          const response = await request(url, { signal });
          if (!response.ok) {
            await response.body?.cancel().catch(() => {});
            throw new Error("HTTP " + response.status);
          }
          return response.json();
        }
        let value;
        try {
          const expired = new Promise((_, reject) => {
            signal.addEventListener("abort", () => reject(signal.reason), { once: true });
          });
          value = await Promise.race([read(), expired]);
        } finally {
          clearTimeout(timer);
        }
        cache.delete(url);
        if (cache.size >= limit) cache.delete(cache.keys().next().value);
        cache.set(url, { value, until: now() + ttl });
        return value;
      }).finally(() => pending.delete(url));
      pending.set(url, job);
    }
    return structuredClone(await pending.get(url));
  };
}
