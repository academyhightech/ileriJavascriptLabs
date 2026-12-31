import { fork } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

async function trial(mode) {
  const child = fork(new URL("./B09.yuk.mjs", import.meta.url), [mode]);
  const controller = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]);
  child.once("exit", () => controller.abort());
  try {
    const [port] = await once(child, "message", { signal });
    async function get(path) {
      const res = await fetch("http://127.0.0.1:" + port + path, { signal });
      assert.equal(res.status, 200);
      return res.json();
    }
    await get("/health");
    const started = once(child, "message", { signal });
    const t = performance.now();
    const scan = get("/scan").then(({ count }) => ({
      count, total: performance.now() - t
    }));
    const probe = started.then(async ([msg]) => {
      assert.equal(msg, "start");
      const before = performance.now();
      const { busy } = await get("/health");
      return { busy, delay: performance.now() - before };
    });
    const [result, health] = await Promise.all([scan, probe]);
    assert.equal(result.count, 80_000_000);
    return { mode, ...result, ...health };
  } finally {
    controller.abort();
    if (child.exitCode === null && child.signalCode === null) {
      const done = once(child, "exit");
      child.kill();
      await done;
    }
  }
}

console.log("round,mode,count,total_ms,health_ms,busy");
for (let round = 1; round <= 5; round++) {
  const modes = round % 2 ? ["main", "worker"] : ["worker", "main"];
  for (const mode of modes) {
    const r = await trial(mode);
    console.log([round, mode, r.count, r.total.toFixed(2),
      r.delay.toFixed(2), r.busy].join(","));
  }
}
