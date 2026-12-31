import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "./B03.mjs";
import { openings, firstFit } from "./B04.mjs";

function setup() {
  const a = createRoom();
  const b = createRoom();
  const c = createRoom();
  const d = createRoom();
  a.request(3);
  c.request(2);
  d.request(1);
  return [["A", a], ["B", b], ["C", c], ["D", d]];
}

test("İlk uygun salon B, üretilen satır sayıları iki ve dört", () => {
  const rooms = setup();
  const lazy = [];
  const eager = [];
  const cursor = openings(rooms, lazy);
  assert.deepEqual(lazy, []);

  const match = firstFit(cursor, 3);
  const all = Array.from(openings(rooms, eager));
  assert.deepEqual(match, { name: "B", free: 4 });
  assert.deepEqual(firstFit(all, 3), match);
  assert.deepEqual(lazy, ["A", "B"]);
  assert.deepEqual(eager, ["A", "B", "C", "D"]);
  assert.equal(cursor.next().done, true);
});

test("Beş kişilik grup için her iki yol da sona ulaşır", () => {
  const rooms = setup();
  const lazy = [];
  const eager = [];
  assert.equal(firstFit(openings(rooms, lazy), 5), null);
  assert.equal(firstFit(Array.from(openings(rooms, eager)), 5), null);
  assert.deepEqual(lazy, ["A", "B", "C", "D"]);
  assert.deepEqual(eager, lazy);
});

test("Elle ilerletilen üreteç sonraki salonu o anda okur", () => {
  const rooms = setup();
  const trace = [];
  const cursor = openings(rooms, trace);
  assert.equal(cursor.next().value.name, "A");
  const b = rooms[1][1];
  assert.equal(b.request(2), "Kabul");
  assert.deepEqual(cursor.next().value, { name: "B", free: 2 });
  assert.deepEqual(trace, ["A", "B"]);
});

test("Boş kaynak ve geçersiz grup farklı sonuç verir", () => {
  assert.equal(firstFit(openings([], []), 3), null);
  const trace = [];
  const cursor = openings(setup(), trace);
  assert.throws(() => firstFit(cursor, 0), RangeError);
  assert.deepEqual(trace, []);
  assert.equal(firstFit(cursor, 1).name, "A");
});
