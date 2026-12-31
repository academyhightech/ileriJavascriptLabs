import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "./B03.mjs";
import { watchOccupancy } from "./B05.pano.mjs";

function setup(room = createRoom()) {
  const frames = [];
  const panel = watchOccupancy(room, free => frames.push(free));
  const write = n => Reflect.set(panel, "occupied", n);
  return { room, panel, write, frames };
}

test("Tekrar ve ret ekranı yenilemez", () => {
  const { write, frames, room } = setup();
  assert.deepEqual([write(21), write(21), write(25)], [true, true, false]);
  assert.equal(room.occupied, 21);
  assert.deepEqual(frames, [3]);
});

test("İki sınır da geçerli, ekran değişiklik sırasını izler", () => {
  const { write, frames } = setup();
  assert.equal(write(24), true);
  assert.equal(write(0), true);
  assert.deepEqual(frames, [0, 24]);
});

test("Geçersiz değerler hedefe ulaşmaz", () => {
  const { write, frames, room } = setup();
  for (const n of [-1, 25, 1.5, "21", NaN, Infinity]) {
    assert.equal(write(n), false);
    assert.equal(room.occupied, 20);
  }
  assert.deepEqual(frames, []);
});

test("Geçerli değer donmuş hedefe yazılamaz", () => {
  const { write, frames, room, panel } = setup(Object.freeze(createRoom()));
  assert.equal(write(21), false);
  assert.equal(write(20), false);
  assert.throws(() => { panel.occupied = 21; }, TypeError);
  assert.throws(() => panel.request(3), TypeError);
  assert.equal(room.occupied, 20);
  assert.deepEqual(frames, []);
});

test("Başka anahtar ve başka alıcı reddedilir", () => {
  const { panel, frames, room } = setup();
  const view = Object.create(panel);
  assert.equal(Reflect.set(panel, "capacity", 22), false);
  assert.equal(Reflect.set(view, "occupied", 21), false);
  assert.equal(Object.hasOwn(view, "occupied"), false);
  assert.equal(room.capacity, 24);
  assert.equal(room.occupied, 20);
  assert.deepEqual(frames, []);
});

test("Kabul edilen grup ekranı bir kez yeniler", () => {
  const { panel, frames } = setup();
  assert.equal(panel.request(3), "Kabul");
  assert.equal(panel.request(2), "Yer yok");
  assert.deepEqual(frames, [1]);
});

test("Sabit veri özelliği için çelişkili tuzak sonuçları hata verir", () => {
  const room = Object.freeze(createRoom());
  const fake = new Proxy(room, { get: () => 21, set: () => true });
  assert.throws(() => fake.occupied, TypeError);
  assert.throws(() => Reflect.set(fake, "occupied", 21), TypeError);
  assert.equal(Reflect.set(fake, "occupied", 20), true);
  assert.equal(room.occupied, 20);
});

test("Bakım kapasitesi hem sınırı hem ekranı belirler", () => {
  const room = createRoom();
  room.capacity = 22;
  const { write, frames } = setup(room);
  assert.equal(write(21), true);
  assert.equal(write(23), false);
  assert.equal(write(22), true);
  assert.deepEqual(frames, [1, 0]);
});

test("Ekran hatası kabul edilen grubu geri almaz", () => {
  const room = createRoom();
  const failure = new Error("Pano kapalı");
  const panel = watchOccupancy(room, () => { throw failure; });
  assert.throws(() => panel.request(3), error => error === failure);
  assert.equal(room.occupied, 23);
});

test("Geçersiz hedef kapasitesi yazmayı ve NaN ekranını engeller", () => {
  for (const badCapacity of [undefined, null, "24", 0, -1, 1.5, NaN, Infinity]) {
    const room = { capacity: badCapacity, occupied: 20 };
    const { write, frames } = setup(room);
    assert.equal(write(21), false);
    assert.equal(write(0), false);
    assert.equal(room.occupied, 20);
    assert.deepEqual(frames, []);
  }
});
