import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";

const rooms = Array.from({ length: 1000 }, (_, code) => ({
  code, capacity: 24, sold: code % 25,
}));
const codes = Array.from({ length: 1000 }, (_, i) => (i * 37) % 1000);

function scan() {
  return codes.map(code => {
    const room = rooms.find(item => item.code === code);
    return room.capacity - room.sold;
  });
}

function indexed() {
  const index = new Map(rooms.map(room => [room.code, room]));
  return codes.map(code => {
    const room = index.get(code);
    return room.capacity - room.sold;
  });
}

const expected = codes.map(code => 24 - (code % 25));
const jobs = [scan, indexed];
for (let i = 0; i < 5; i++) {
  for (const job of jobs) assert.deepEqual(job(), expected);
}

const times = { scan: [], indexed: [] };
for (let i = 0; i < 20; i++) {
  for (const job of i % 2 ? [indexed, scan] : jobs) {
    const start = performance.now();
    const result = job();
    const elapsed = performance.now() - start;
    assert.deepEqual(result, expected);
    times[job.name].push(elapsed);
  }
}

console.log(process.version, rooms.length, codes.length);
for (const [name, values] of Object.entries(times)) {
  const sorted = values.toSorted((a, b) => a - b);
  const median = (sorted[9] + sorted[10]) / 2;
  console.log(name, values.map(ms => ms.toFixed(3)).join(" "));
  console.log("Ortanca (ms)", median.toFixed(3));
}
