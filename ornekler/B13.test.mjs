import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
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
