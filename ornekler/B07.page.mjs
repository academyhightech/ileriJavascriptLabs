import { measure } from "./B07.mjs";

function offload(n) {
  return new Promise((resolve, reject) => {
    const url = new URL("./B07.worker.mjs", import.meta.url);
    const worker = new Worker(url, { type: "module" });
    function finish(callback, value) {
      worker.terminate();
      callback(value);
    }
    worker.onmessage = event => finish(resolve, event.data);
    worker.onerror = () => finish(reject, new Error("İşçi çalışmadı"));
    worker.onmessageerror = () => finish(reject, new Error("Mesaj okunamadı"));
    worker.postMessage(n);
  });
}

const frame = () => new Promise(resolve => {
  requestAnimationFrame(() => resolve(performance.now()));
});

export async function run(n, useWorker) {
  const start = await frame();
  let last = start;
  let gap = 0;
  let done = false;
  async function track() {
    do {
      const now = await frame();
      gap = Math.max(gap, now - last);
      last = now;
    } while (!done);
  }
  const tracking = track();
  let result, total;
  try {
    result = useWorker ? await offload(n) : measure(n);
    total = performance.now() - start;
  } finally {
    done = true;
    await tracking;
  }
  return { ...result, start, total, gap };
}

export { offload };
