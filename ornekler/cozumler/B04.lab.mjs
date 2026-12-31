import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "../B03.mjs";
import { openings, firstFit } from "../B04.mjs";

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

test("1. Geçersiz grup için üretim, argümanın hazırlanışına bağlıdır", () => {
  const lazy = [];
  const eager = [];
  const cursor = openings(setup(), lazy);
  assert.throws(() => firstFit(cursor, 0), RangeError);
  assert.throws(() => firstFit(Array.from(openings(setup(), eager)), 0), RangeError);
  assert.deepEqual(lazy, []);
  assert.deepEqual(eager, ["A", "B", "C", "D"]);
  assert.equal(firstFit(cursor, 1).name, "A");
});

test("2. Sabah kaydı sabit kalır, bekleyen üreteç güncel değeri okur", () => {
  const rooms = setup();
  const trace = [];
  const cursor = openings(rooms, trace);
  const morning = Array.from(openings(rooms, []));
  assert.equal(rooms[1][1].request(2), "Kabul");
  assert.deepEqual(firstFit(morning, 3), { name: "B", free: 4 });
  assert.deepEqual(firstFit(cursor, 3), { name: "D", free: 3 });
  assert.deepEqual(trace, ["A", "B", "C", "D"]);
});

test("3. Elle okumada bekleme, erken çıkışta kapanma gözlenir", () => {
  const log = [];
  function* rows() {
    try {
      yield { name: "A", free: 1 };
      yield { name: "B", free: 4 };
    } finally {
      log.push("kapandı");
    }
  }
  const manual = rows();
  assert.equal(manual.next().value.name, "A");
  assert.deepEqual(log, []);
  assert.equal(manual.next().value.name, "B");
  assert.deepEqual(log, []);
  assert.equal(manual.next().done, true);
  assert.deepEqual(log, ["kapandı"]);
  const cursor = rows();
  assert.equal(firstFit(cursor, 1).name, "A");
  assert.deepEqual(log, ["kapandı", "kapandı"]);
  assert.equal(cursor.next().done, true);
});

function bestFit(rows, size) {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError("Geçersiz grup büyüklüğü");
  }
  let best = null;
  for (const row of rows) {
    if (row.free === size) return row;
    if (row.free > size && (best === null || row.free < best.free)) {
      best = row;
    }
  }
  return best;
}

test("4. Tam eşleşmede durur, yer yoksa sona ulaşır", () => {
  for (const [size, name, count] of [
    [1, "A", 1], [2, "C", 3], [3, "D", 4], [4, "B", 2], [5, null, 4]
  ]) {
    const trace = [];
    const result = bestFit(openings(setup(), trace), size);
    if (name === null) assert.equal(result, null);
    else assert.deepEqual(result, { name, free: size });
    assert.equal(trace.length, count);
  }
});

test("4. Eşitlikte ilk aday korunur, hatalı grup kayıt tüketmez", () => {
  const trace = [];
  const rooms = [["A", createRoom()], ["B", createRoom()]];
  assert.equal(bestFit(openings(rooms, trace), 3).name, "A");
  assert.deepEqual(trace, ["A", "B"]);
  for (const size of [0, -1, 1.5, "3", NaN, 2 ** 53]) {
    const log = [];
    assert.throws(() => bestFit(openings(setup(), log), size), RangeError);
    assert.deepEqual(log, []);
  }
  assert.equal(bestFit([], 1), null);
  assert.equal(bestFit([{ free: 5 }, { free: 4 }], 3).free, 4);
});

function* readings(values, log) {
  for (const value of values) {
    log.push(value);
    yield value;
  }
}

function firstAbove(values, limit) {
  for (const value of values) {
    if (value > limit) return value;
  }
  return null;
}

function maximum(values) {
  let peak = null;
  for (const value of values) {
    if (peak === null || value > peak) peak = value;
  }
  return peak;
}

test("Sıcaklıkta ilk aşım ve günlük en yüksek değer", () => {
  for (const [values, prefix, first, peak] of [
    [[18, 21, 25, 24, 28], [18, 21, 25], 25, 28],
    [[18, 24, 25], [18, 24, 25], 25, 25],
    [[-6, -2, -5], [-6, -2, -5], null, -2],
    [[], [], null, null]
  ]) {
    const early = [];
    const all = [];
    assert.equal(firstAbove(readings(values, early), 24), first);
    assert.equal(maximum(readings(values, all)), peak);
    assert.deepEqual(early, prefix);
    assert.deepEqual(all, values);
  }
});
