import { EventEmitter } from "node:events";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { openPanel } from "./B13.mjs";

const MIB = 1024 * 1024;

function runRound(bus, clean, i, bytes, draw) {
  const buffer = new Uint8Array(bytes);
  buffer[0] = i;
  const room = {
    id: i,
    buffer,
    seats: Array.from({ length: 10_000 }, (_, k) => k)
  };
  const close = openPanel(bus, room, draw);
  if (clean) close();
}

export function measureMemory(clean, { rounds = 5, bytes = 2 * MIB, gc = globalThis.gc } = {}) {
  const bus = new EventEmitter();
  const rows = [];
  let calls = 0;
  const draw = () => { calls++; };
  for (let i = 1; i <= rounds; i++) {
    runRound(bus, clean, i, bytes, draw);
    calls = 0;
    bus.emit("update");
    gc?.();
    const { heapUsed, arrayBuffers } = process.memoryUsage();
    rows.push({
      round: i,
      listeners: bus.listenerCount("update"),
      calls,
      heapUsed,
      arrayBuffers
    });
  }
  return rows;
}

function formatTable(rows) {
  return rows.map(({ round, listeners, calls, heapUsed, arrayBuffers }) => ({
    tur: round,
    dinleyici: listeners,
    cizim: calls,
    heapMiB: Number((heapUsed / MIB).toFixed(2)),
    tamponMiB: Number((arrayBuffers / MIB).toFixed(2))
  }));
}

if (import.meta.main) {
  const arg = process.argv[2];
  if (arg === "true" || arg === "false") {
    console.log(JSON.stringify(measureMemory(arg === "true")));
  } else {
    const script = fileURLToPath(import.meta.url);
    for (const clean of [false, true]) {
      const child = spawnSync(
        process.execPath,
        ["--expose-gc", script, String(clean)],
        { encoding: "utf8" }
      );
      if (child.status !== 0) {
        console.error(child.stderr);
        process.exit(child.status ?? 1);
      }
      const rows = JSON.parse(child.stdout);
      console.log(clean ? "Temizlik var (ayrı süreç)" : "Temizlik yok (ayrı süreç)");
      console.table(formatTable(rows));
    }
  }
}
