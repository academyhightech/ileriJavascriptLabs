import test from "node:test";
import assert from "node:assert/strict";
import { reserve, loadAndReserve, reserveNow } from "./B01.mjs";

function newRoom() {
  return { capacity: 24, occupied: 20 };
}

test("Doğrudan çağrıda son dört yer dolar", () => {
  const a = newRoom();
  assert.equal(reserve(a, 4), "Kabul");
  assert.equal(a.occupied, 24);
  assert.equal(reserve(a, 1), "Yer yok");
  assert.equal(a.occupied, 24);
});

test("Yükleme beklenirken iki salon da başlangıç durumunda", async () => {
  const a = newRoom();
  const b = newRoom();
  const result = loadAndReserve(async () => a, 4);
  assert.equal(a.occupied, 20);
  assert.equal(b.occupied, 20);
  assert.equal(await result, "Kabul");
  assert.equal(a.occupied, 24);
  assert.equal(b.occupied, 20);
});

test("async işlev ilk beklemeden önce kayıt değiştirebilir", async () => {
  const a = newRoom();
  const result = reserveNow(a, 4);
  assert.equal(a.occupied, 24);
  assert.equal(await result, "Kabul");
  assert.equal(a.occupied, 24);
});

test("Yükleme hatası çağırana ulaşır", async () => {
  const fail = async () => { throw new Error("Okuma hatası"); };
  await assert.rejects(loadAndReserve(fail, 4), /Okuma hatası/);
});

test("Geçersiz istek ve fazla talep doluluğu korur", async () => {
  const a = newRoom();
  for (const size of [0, -1, 1.5, "4", NaN]) {
    assert.equal(await loadAndReserve(async () => a, size), "Geçersiz istek");
    assert.equal(a.occupied, 20);
  }
  assert.equal(await loadAndReserve(async () => a, 5), "Yer yok");
  assert.equal(a.occupied, 20);
});

test("Geçersiz salon kaydı reddedilir", () => {
  assert.equal(reserve(null, 1), "Geçersiz salon");
  const room = { capacity: 24, occupied: 25 };
  assert.equal(reserve(room, 1), "Geçersiz salon");
  assert.equal(room.occupied, 25);
});
