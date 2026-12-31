import test from "node:test";
import assert from "node:assert/strict";
import { createDesk } from "../B02.mjs";

function createDisplayDesk() {
  const desk = createDesk();
  const snapshot = () => ({
    occupied: desk.occupied(),
    available: desk.available()
  });
  return { ...desk, snapshot };
}

test("1. Eski görüntü ile canlı gösterge", () => {
  const a = createDisplayDesk();
  const b = createDisplayDesk();
  const before = a.snapshot();
  const readFree = a.available;
  assert.equal(a.request(3), "Kabul");
  assert.deepEqual(before, { occupied: 20, available: 4 });
  assert.equal(readFree(), 1);
  assert.deepEqual(a.snapshot(), { occupied: 23, available: 1 });
  assert.equal(b.available(), 4);
});

test("2. Görüntüyü değiştirmek gişeyi etkilemez", () => {
  const a = createDisplayDesk();
  const b = createDisplayDesk();
  const old = a.snapshot();
  assert.equal(a.request(3), "Kabul");
  old.occupied = 100;
  assert.equal(a.occupied(), 23);
  assert.equal(b.occupied(), 20);
});

test("3. Ret sonrasında değerler aynı, nesneler ayrı", () => {
  const a = createDisplayDesk();
  assert.equal(a.request(3), "Kabul");
  const before = a.snapshot();
  assert.equal(a.request(2), "Yer yok");
  const after = a.snapshot();
  assert.notEqual(before, after);
  assert.deepEqual(before, after);
  assert.equal(after.available, 1);
});

test("4. Yeni bir okuyucu aynı salonu izleyebilir", () => {
  const a = createDesk();
  const b = createDesk();
  const second = () => a.available();
  assert.notEqual(second, a.available);
  assert.equal(a.request(2), "Kabul");
  assert.deepEqual([second(), a.available(), b.available()], [2, 2, 4]);
});

function createAttemptTracker() {
  let left = 2;
  const remaining = () => left;
  function submit() {
    if (left === 0) return "Hak kalmadı";
    left--;
    return "Kaydedildi";
  }
  return { submit, remaining };
}

test("Aktarım. İki ekran aynı öğrenciyi izler, diğer öğrenci bağımsızdır", () => {
  const first = createAttemptTracker();
  const other = createAttemptTracker();
  const screen = first.remaining;
  const secondScreen = () => first.remaining();
  for (const [result, left] of [["Kaydedildi", 1], ["Kaydedildi", 0], ["Hak kalmadı", 0]]) {
    assert.equal(first.submit(), result);
    assert.deepEqual([screen(), secondScreen(), other.remaining()], [left, left, 2]);
  }
});

test("Aktarım. Kopya aynı hakları kullanır", () => {
  const first = createAttemptTracker();
  const copy = { ...first };
  assert.equal(copy.submit, first.submit);
  assert.equal(copy.submit(), "Kaydedildi");
  assert.equal(first.remaining(), 1);
});
