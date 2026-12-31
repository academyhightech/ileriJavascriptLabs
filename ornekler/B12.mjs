import { setTimeout as pause } from "node:timers/promises";

export async function pool(items, read, signal) {
  signal.throwIfAborted();
  const results = [];
  let next = 0;
  async function worker() {
    while (next < items.length) {
      signal.throwIfAborted();
      const index = next++;
      results[index] = await read(items[index], signal);
    }
  }
  const settled = await Promise.allSettled([worker(), worker()]);
  signal.throwIfAborted();
  const failed = settled.find(task => task.status === "rejected");
  if (failed) throw failed.reason;
  return results;
}

export class ServiceError extends Error {
  constructor(message = "HTTP 503", retryAfterMs = null) {
    super(message);
    this.retryAfterMs = retryAfterMs;
  }
}

export function parseRetryAfter(value, now = Date.now) {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed) * 1000;
  const timestamp = Date.parse(trimmed);
  if (Number.isNaN(timestamp)) return null;
  return Math.max(0, timestamp - now());
}

export async function retry(get, signal, delay = 100) {
  signal.throwIfAborted();
  try {
    return await get(signal);
  } catch (error) {
    signal.throwIfAborted();
    if (!(error instanceof ServiceError)) throw error;
    try {
      await pause(delay, undefined, { signal });
    } catch (cause) {
      signal.throwIfAborted();
      throw cause;
    }
    signal.throwIfAborted();
    try {
      return await get(signal);
    } catch (cause) {
      signal.throwIfAborted();
      throw cause;
    }
  }
}

export async function retryWithBudget(get, {
  signal,
  maxAttempts = 4,
  baseDelay = 50,
  maxDelay = 400,
  budgetMs = 500,
  idempotent = true,
  random = Math.random,
  now = Date.now,
  wait = pause,
  createTimeoutSignal = AbortSignal.timeout
} = {}) {
  signal?.throwIfAborted();
  const deadline = now() + budgetMs;
  const budget = createTimeoutSignal?.(budgetMs);
  const signals = [signal, budget].filter(Boolean);
  const limit = signals.length > 1
    ? AbortSignal.any(signals)
    : signals[0] ?? new AbortController().signal;
  for (let attempt = 1; ; attempt++) {
    try {
      const result = await get(limit);
      limit.throwIfAborted();
      return result;
    } catch (error) {
      limit.throwIfAborted();
      if (!idempotent || !(error instanceof ServiceError) || attempt >= maxAttempts) {
        throw error;
      }
      const exp = Math.min(maxDelay, baseDelay * (2 ** (attempt - 1)));
      const jittered = Math.round(exp * (0.5 + 0.5 * random()));
      const delay = error.retryAfterMs === null
        ? jittered
        : Math.max(jittered, error.retryAfterMs);
      const remaining = deadline - now();
      if (delay >= remaining) throw error;
      try {
        await wait(delay, undefined, { signal: limit });
      } catch (cause) {
        limit.throwIfAborted();
        throw cause;
      }
      limit.throwIfAborted();
      if (now() >= deadline) throw error;
    }
  }
}

export async function report(url, signal) {
  const response = await fetch(url, { signal });
  if (response.status === 503) {
    const retryAfterMs = parseRetryAfter(response.headers.get("Retry-After"));
    throw new ServiceError("HTTP 503", retryAfterMs);
  }
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

export function racePanel(read, show) {
  let current;
  let latest = 0;
  return async function search(count) {
    const id = ++latest;
    current?.abort();
    current = new AbortController();
    try {
      const result = await read(count, current.signal);
      if (id === latest) show(result);
    } catch (error) {
      if (id === latest) throw error;
    }
  };
}

if (import.meta.main) {
  const rooms = [..."ABCDE"];
  const gates = rooms.map(() => Promise.withResolvers());
  const started = rooms.map(() => Promise.withResolvers());
  const controller = new AbortController();
  const pending = pool(rooms, async room => {
    const i = rooms.indexOf(room);
    console.log("Başladı", room);
    started[i].resolve();
    await gates[i].promise;
    console.log("Bitti", room);
    return room;
  }, controller.signal);
  for (const i of [1, 2, 3, 4, 0]) {
    await started[i].promise;
    gates[i].resolve();
  }
  console.log("Sonuç", (await pending).join(" "));
  const signal = AbortSignal.timeout(0);
  let sum = 0;
  for (let i = 0; i < 1_000_000; i++) sum += i;
  console.log(sum, signal.aborted);
  await pause(10);
  console.log(signal.reason.name);
}
