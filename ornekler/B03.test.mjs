import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "./B03.mjs";

test("Doluluk yerel, kapasite ve yöntemler ortak", () => {
  const a = createRoom();
  const b = createRoom();
  const proto = Object.getPrototypeOf(a);

  assert.equal(proto, Object.getPrototypeOf(b));
  assert.equal(Object.hasOwn(a, "occupied"), true);
  for (const key of ["capacity", "available", "request"]) {
    assert.equal(Object.hasOwn(a, key), false);
    assert.equal(Object.hasOwn(proto, key), true);
  }
  assert.equal(a.request, b.request);
  assert.equal(a.available, b.available);
});

test("A'daki iki koltuk kapalıyken B üç kişiyi alabilir", () => {
  const a = createRoom();
  const b = createRoom();
  a.capacity = 22;

  assert.equal(a.request(3), "Yer yok");
  assert.equal(b.request(3), "Kabul");
  assert.equal(a.occupied, 20);
  assert.equal(b.occupied, 23);
  assert.equal(a.available(), 2);
  assert.equal(b.available(), 1);

  delete a.capacity;
  assert.equal(Object.hasOwn(a, "capacity"), false);
  assert.equal(a.request(3), "Kabul");
  assert.equal(a.available(), 1);
});

test("Tanımsız yerel kapasite varsayılanı gölgeler", () => {
  const a = createRoom();
  a.capacity = undefined;
  assert.equal(Object.hasOwn(a, "capacity"), true);
  assert.equal(a.request(1), "Geçersiz salon");
  assert.equal(a.occupied, 20);
});

test("Göstergenin hangi salona bağlı olduğu önemlidir", () => {
  const a = createRoom();
  const display = a.available;
  assert.throws(() => display(), TypeError);

  const displayA = a.available.bind(a);
  assert.equal(displayA(), 4);
  assert.equal(a.request(3), "Kabul");
  assert.equal(displayA(), 1);
});
