import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRoom } from "./B03.mjs";
import { Room, LoggedRoom, withLog } from "./B03.sinif.mjs";

test("B03.zincir.mjs gölgeleme ve silme sırasını doğrular", () => {
  const script = fileURLToPath(new URL("./B03.zincir.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(run.stdout.trim().split(/\r?\n/), [
    "24 24 false true",
    "22 24 true true",
    "undefined 24 true true",
    "24 24 false true"
  ]);
});

test("Çok düzeyli zincirde öz, miras alınan ve prototipsiz özellikler ayrılır", () => {
  const a = createRoom();
  const b = createRoom();
  const desk = Object.create(a);
  desk.floor = undefined;
  a.note = undefined;

  assert.deepEqual([Object.hasOwn(desk, "floor"), "floor" in desk, desk.floor], [true, true, undefined]);
  assert.deepEqual([Object.hasOwn(desk, "note"), Object.hasOwn(a, "note"), "note" in desk], [false, true, true]);
  assert.deepEqual([Object.hasOwn(desk, "capacity"), "capacity" in desk, desk.capacity], [false, true, 24]);
  assert.deepEqual([Object.hasOwn(desk, "toString"), "toString" in desk], [false, true]);
  assert.deepEqual([Object.hasOwn(desk, "missing"), "missing" in desk, desk.missing], [false, false, undefined]);

  const bare = Object.create(null);
  assert.equal(Object.getPrototypeOf(bare), null);
  assert.equal("toString" in bare, false);
  assert.equal(bare.toString, undefined);

  a.available = () => 99;
  assert.deepEqual([desk.available(), a.available(), b.available()], [99, 99, 4]);
  delete a.available;
  assert.equal(a.available, b.available);
  assert.equal(desk.available(), 4);

  const defaults = { capacity: 24 };
  const c = Object.create(defaults);
  const d = Object.create(defaults);
  c.capacity -= 2;
  assert.deepEqual([c.capacity, d.capacity, Object.hasOwn(c, "capacity")], [22, 24, true]);
  defaults.capacity = 26;
  assert.deepEqual([c.capacity, d.capacity], [22, 26]);
  delete c.capacity;
  assert.deepEqual([c.capacity, d.capacity, Object.hasOwn(c, "capacity")], [26, 26, false]);
});

test("Aynı prototip yöntemi çağrı biçimine göre farklı alıcıya bağlanır", () => {
  const a = createRoom();
  const b = createRoom();

  assert.equal(a.request(2), "Kabul");
  assert.deepEqual([a.occupied, b.occupied], [22, 20]);

  const detachedAvailable = a.available;
  const detachedRequest = a.request;
  assert.throws(() => detachedAvailable(), TypeError);
  assert.equal(detachedRequest(1), "Geçersiz salon");

  assert.equal(detachedAvailable.call(b), 4);
  assert.equal(detachedRequest.apply(b, [3]), "Kabul");
  assert.deepEqual([a.occupied, b.occupied], [22, 23]);

  const boundAvailableA = a.available.bind(a);
  const boundRequestA = a.request.bind(a);
  assert.equal(boundAvailableA.call(b), 2);
  assert.equal(boundRequestA.apply(b, [2]), "Kabul");
  assert.deepEqual([a.occupied, b.occupied], [24, 23]);

  b.boundFromA = boundAvailableA;
  b.borrowed = a.available;
  assert.deepEqual([b.boundFromA(), b.borrowed()], [0, 1]);

  function refresh(readFree) {
    return readFree() + " boş";
  }
  assert.throws(() => refresh(a.available), TypeError);
  assert.throws(() => refresh(a.available()), TypeError);
  assert.equal(refresh(a.available.bind(a)), "0 boş");
  assert.equal(refresh(() => a.available()), "0 boş");
});

test("Sınıf yöntemi özel alan markası ister, nesne yöntemi ördek tiplemeyle çalışır", () => {
  const protoRoom = createRoom();
  const duck = { capacity: 10, occupied: 7 };
  assert.equal(protoRoom.available.call(duck), 3);
  assert.equal(protoRoom.request.call(duck, 2), "Kabul");
  assert.equal(duck.occupied, 9);

  const classRoom = new Room();
  assert.throws(() => Room.prototype.available.call(duck), TypeError);
  assert.throws(() => Room.prototype.request.call(protoRoom, 1), TypeError);

  const detachedRequest = classRoom.request;
  assert.throws(() => detachedRequest(1), TypeError);
  assert.equal(detachedRequest.call(classRoom, 2), "Kabul");
  assert.equal(classRoom.occupied, 22);

  assert.throws(() => LoggedRoom.prototype.request.call(classRoom, 1), TypeError);
  assert.equal(classRoom.occupied, 23);

  assert.throws(() => new classRoom.available(), TypeError);
  assert.throws(() => new protoRoom.available(), TypeError);
});

test("Sarmalayıcıdaki ok işlevi ve kapanım yöntemleri çağrı biçiminden etkilenmez", () => {
  const a = new Room();
  const b = new Room();
  const desk = withLog(a);

  assert.equal(b.request(4), "Kabul");
  const show = desk.available;
  const send = desk.request;

  assert.equal(show(), 4);
  assert.equal(show.call(b), 4);
  assert.equal(send(2), "Kabul");
  assert.equal(send.call(b, 1), "Kabul");
  assert.equal(a.occupied, 23);
  assert.equal(b.occupied, 24);
  assert.deepEqual(desk.history(), ["Kabul", "Kabul"]);
});
