import { report } from "./B08.report.mjs";

export function adapt(find, id) {
  return n => {
    const { total, hits } = find(id);
    if (total !== n || !Number.isSafeInteger(hits) || hits < 0 || hits > n)
      throw new RangeError("Geçersiz kayıt");
    return { count: hits };
  };
}

export function observe(scan, notify) {
  return async n => {
    const result = await scan(n);
    notify(result.count);
    return result;
  };
}

export function createPanel() {
  const listeners = new Set();
  return {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    publish(count) {
      for (const fn of [...listeners]) fn(count);
    }
  };
}

export function command(id, n, panel) {
  return async () => {
    const { default: find } = await import("./B08.arsiv.cjs");
    return report(n, observe(adapt(find, id), panel.publish));
  };
}
