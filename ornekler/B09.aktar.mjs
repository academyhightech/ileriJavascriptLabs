import { once } from "node:events";
import { cpus, release, totalmem } from "node:os";
import { Worker, isMainThread, parentPort } from "node:worker_threads";

if (!isMainThread) {
  parentPort.on("message", buffer => {
    const bytes = new Uint8Array(buffer);
    parentPort.postMessage({
      received: bytes.length,
      sum: bytes[0] + bytes.at(-1)
    });
  });
  parentPort.postMessage("ready");
}

async function send(worker, size, transfer) {
  const bytes = new Uint8Array(size).fill(3);
  bytes[size - 1] = 7;
  const buffer = bytes.buffer;
  const list = transfer ? [buffer] : [];
  const reply = once(worker, "message");
  const start = performance.now();
  worker.postMessage(buffer, list);
  const [result] = await reply;
  const ms = performance.now() - start;
  return { size, transfer, ms, remaining: buffer.byteLength, ...result };
}

export async function measure(sizes = [1024, 8 * 1024 ** 2]) {
  const start = performance.now();
  const worker = new Worker(new URL(import.meta.url));
  try {
    await once(worker, "message");
    const startupMs = performance.now() - start;
    const rows = [];
    for (const size of sizes) {
      for (const transfer of [false, true]) await send(worker, size, transfer);
      for (let round = 1; round <= 10; round++) {
        const order = round % 2 ? [false, true] : [true, false];
        for (const transfer of order) {
          rows.push({ round, ...await send(worker, size, transfer) });
        }
      }
    }
    return { startupMs, rows };
  } finally {
    await worker.terminate();
  }
}

if (isMainThread && import.meta.main) {
  const { startupMs, rows } = await measure();
  const environment = {
    node: process.version, os: process.platform, release: release(),
    cpu: cpus()[0]?.model, ramBytes: totalmem()
  };
  const medians = [];
  for (const size of new Set(rows.map(row => row.size))) {
    for (const transfer of [false, true]) {
      const times = rows.filter(r => r.size === size && r.transfer === transfer)
        .map(r => r.ms).sort((a, b) => a - b);
      medians.push({ size, transfer, ms: (times[4] + times[5]) / 2 });
    }
  }
  console.log(JSON.stringify({ environment, startupMs, medians, rows }, null, 2));
}
