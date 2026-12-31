import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "./B03.mjs";
import { openings, firstFit } from "./B04.mjs";
import { observe } from "./B05.mjs";

test("İlk uygun salon B, C üzerinde okuma yok", () => {
  const rooms = [createRoom(), createRoom(), createRoom()];
  rooms[0].request(3);
  const logs = [[], [], []];
  const names = ["A", "B", "C"];
  const pairs = rooms.map((room, i) => [names[i], room]);
  const watched = pairs.map(([name, room], i) =>
    [name, observe(room, logs[i])]);

  const raw = firstFit(openings(pairs, []), 3);
  const result = firstFit(openings(watched, []), 3);
  assert.deepEqual(raw, { name: "B", free: 4 });
  assert.deepEqual(result, raw);
  const reads = ["available", "capacity", "occupied"]
    .map(key => ({ op: "get", key }));
  assert.deepEqual(logs, [reads, reads, []]);
});

test("Kararlar ve doluluk aynı, yalnızca kabulde yazma var", () => {
  const raw = createRoom();
  const target = createRoom();
  const events = [];
  const watched = observe(target, events);

  for (const size of [3, 2, 0, 1]) {
    events.length = 0;
    const decision = raw.request(size);
    assert.equal(watched.request(size), decision);
    assert.equal(target.occupied, raw.occupied);
    const writes = events.filter(event => event.op === "set");
    assert.deepEqual(writes, decision === "Kabul"
      ? [{ op: "set", key: "occupied" }] : []);
  }
});

test("Alıcı değişince hesaplanan özellik yerel sınırı kullanır", () => {
  const room = {
    capacity: 24, occupied: 20,
    get free() { return this.capacity - this.occupied; }
  };
  const events = [];
  const watched = observe(room, events);
  assert.equal(watched.free, room.free);
  assert.deepEqual(events.map(e => e.key),
    ["free", "capacity", "occupied"]);

  const view = Object.create(watched);
  view.capacity = 22;
  assert.equal(Object.hasOwn(view, "capacity"), true);
  assert.equal(room.capacity, 24);
  events.length = 0;
  assert.equal(view.free, 2);
  assert.deepEqual(events.map(e => e.key), ["free", "occupied"]);
});

test("Başarısız yazma girişimi de kaydedilir", () => {
  const target = Object.freeze(createRoom());
  const events = [];
  const watched = observe(target, events);
  assert.equal(Reflect.set(watched, "occupied", 21), false);
  assert.deepEqual(events, [{ op: "set", key: "occupied" }]);
  assert.equal(target.occupied, 20);
  assert.throws(() => { watched.occupied = 21; }, TypeError);
  assert.equal(events.length, 2);
});
