import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { measure, openPanel } from "./B13.mjs";

test("Her turda yalnızca son bildirimin çizimleri sayılır", () => {
  for (const n of [0, 1, 5]) {
    const rounds = Array.from({ length: n }, (_, i) => i + 1);
    assert.deepEqual(measure(false, n), rounds.map(i => [i, i, i]));
    assert.deepEqual(measure(true, n), rounds.map(i => [i, 0, 0]));
  }
});

test("A iki kez kapatılsa da B açık kalır", () => {
  const bus = new EventEmitter();
  const seen = [];
  const draw = room => seen.push(room.id);
  const a = openPanel(bus, { id: "A" }, draw);
  const b = openPanel(bus, { id: "B" }, draw);
  bus.emit("update");
  a();
  a();
  bus.emit("update");
  assert.equal(bus.listenerCount("update"), 1);
  b();
  bus.emit("update");
  assert.deepEqual(seen, ["A", "B", "B"]);
  assert.equal(bus.listenerCount("update"), 0);
});

test("Temizliksiz ve temizlikli koşullar ayrı süreçlerde ölçülür", () => {
  const script = fileURLToPath(new URL("./B13.bellek.mjs", import.meta.url));
  const run = clean => {
    const child = spawnSync(
      process.execPath,
      ["--expose-gc", script, String(clean)],
      { encoding: "utf8" }
    );
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout);
  };
  const leaked = run(false);
  const cleaned = run(true);
  assert.equal(leaked.length, 5);
  assert.equal(cleaned.length, 5);
  assert.deepEqual(leaked.map(r => r.listeners), [1, 2, 3, 4, 5]);
  assert.deepEqual(cleaned.map(r => r.listeners), [0, 0, 0, 0, 0]);
  for (let i = 1; i < leaked.length; i++) {
    assert.ok(leaked[i].arrayBuffers > leaked[i - 1].arrayBuffers);
  }
  assert.ok(cleaned.at(-1).arrayBuffers < leaked[1].arrayBuffers);
  assert.ok(cleaned.at(-1).heapUsed < leaked.at(-1).heapUsed);
});
