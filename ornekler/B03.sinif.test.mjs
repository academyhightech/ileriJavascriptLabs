import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "./B03.mjs";
import { Room, LoggedRoom, withLog } from "./B03.sinif.mjs";

test("Yöntem ortak, özel kayıt her örnekte ayrı", () => {
  const a = new Room();
  const b = new Room();
  assert.equal(a.available, b.available);
  assert.equal(Object.hasOwn(Room.prototype, "available"), true);
  assert.equal(a.request(3), "Kabul");
  assert.deepEqual([a.occupied, b.occupied], [23, 20]);
  assert.deepEqual([a.available(), b.available()], [1, 4]);
});

test("Açık ad, özel alanın yerini tutmaz", () => {
  const a = new Room();
  assert.throws(() => { a.occupied = 30; }, TypeError);
  a["#state"] = { capacity: 24, occupied: 0 };
  assert.equal(Object.hasOwn(a, "#state"), true);
  assert.equal(a.available(), 4);
  assert.equal(a.request(5), "Yer yok");
  assert.equal(a.occupied, 20);
});

test("Prototipi paylaşmak özel alanı sağlamaz", () => {
  const imitation = Object.create(Room.prototype);
  assert.equal(imitation instanceof Room, true);
  assert.equal(imitation.available, Room.prototype.available);
  assert.throws(() => imitation.available(), TypeError);
});

test("Alt sınıf talebi devreder, geçmişi ayrı tutar", () => {
  const a = new LoggedRoom();
  const b = new LoggedRoom();
  assert.equal(Object.getPrototypeOf(LoggedRoom.prototype), Room.prototype);
  assert.equal(a.available, Room.prototype.available);
  assert.notEqual(a.request, Room.prototype.request);
  assert.equal(a.request(4), "Kabul");
  assert.equal(a.request(1), "Yer yok");
  assert.equal(a.occupied, 24);
  assert.equal(a.available(), 0);
  a.history().pop();
  assert.deepEqual(a.history(), ["Kabul", "Yer yok"]);
  assert.deepEqual(b.history(), []);
});

test("Sarmalayıcı var olan salonun son durumunu okur", () => {
  const a = createRoom();
  assert.equal(a.request(1), "Kabul");
  const desk = withLog(a);
  assert.equal(desk.request(3), "Kabul");
  assert.equal(a.occupied, 24);
  assert.equal(desk.occupied, 24);
  assert.equal(desk.request(1), "Yer yok");
  assert.equal(desk.available(), 0);
  desk.history().pop();
  assert.deepEqual(desk.history(), ["Kabul", "Yer yok"]);
});

test("Aynı kayda iki yoldan ulaşılır, yalnız bir yol günlüğe girer", () => {
  const a = new Room();
  const desk = withLog(a);
  assert.equal(desk.request(3), "Kabul");
  assert.equal(a.request(1), "Kabul");
  assert.equal(desk.occupied, 24);
  assert.deepEqual(desk.history(), ["Kabul"]);
  assert.equal(desk.request(1), "Yer yok");
  assert.deepEqual(desk.history(), ["Kabul", "Yer yok"]);
});
