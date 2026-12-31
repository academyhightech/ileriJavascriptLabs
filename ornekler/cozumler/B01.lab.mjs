import test from "node:test";
import assert from "node:assert/strict";
import { reserve, loadAndReserve } from "../B01.mjs";

const newRoom = () => ({ capacity: 24, occupied: 20 });

test("1. B salonunda ret ve kabul, A değişmez", async () => {
  const a = newRoom();
  const b = newRoom();
  for (const [size, decision, after] of [[5, "Yer yok", 20], [4, "Kabul", 24]]) {
    const pending = loadAndReserve(() => b, size);
    assert.deepEqual([a.occupied, b.occupied], [20, 20]);
    assert.equal(await pending, decision);
    assert.deepEqual([a.occupied, b.occupied], [20, after]);
    if (size === 5) assert.equal(b.capacity - b.occupied, 4);
  }
});

test("2. Aynı nesne ile kopyanın etkileri farklıdır", async () => {
  const a = newRoom();
  const b = a;
  const c = { ...a };
  assert.equal(await loadAndReserve(() => b, 4), "Kabul");
  assert.deepEqual([a.occupied, b.occupied, c.occupied], [24, 24, 20]);
});

test("3. Yükleyici çağrı sırasında çalışır, karar bekler", async () => {
  const a = newRoom();
  const log = [];
  const pending = loadAndReserve(() => {
    log.push("okuma");
    return a;
  }, 4);
  log.push(a.occupied);
  log.push(await pending);
  log.push(a.occupied);
  assert.deepEqual(log, ["okuma", 20, "Kabul", 24]);
});

test("4. Karar önceliği ve doluluk sınırları", () => {
  for (const [occupied, size, decision, expected] of [
    [25, 0, "Geçersiz salon", 25],
    [20, 0, "Geçersiz istek", 20],
    [20, 3, "Kabul", 23],
    [20, 4, "Kabul", 24],
    [20, 5, "Yer yok", 20]
  ]) {
    const room = { capacity: 24, occupied };
    assert.equal(reserve(room, size), decision);
    assert.equal(room.occupied, expected);
  }
});

function borrow(book) {
  if (book.copies === 0) return "Stok yok";
  book.copies--;
  return "Verildi";
}

async function loadAndBorrow(loadBook) {
  return borrow(await loadBook());
}

test("Aktarım. Son kopya verilir, boş stokta istek reddedilir", async () => {
  for (const [copies, decision, after] of [
    [3, "Verildi", 2], [1, "Verildi", 0], [0, "Stok yok", 0]
  ]) {
    const ready = { copies };
    assert.equal(borrow(ready), decision);
    assert.equal(ready.copies, after);
    const book = { copies };
    const pending = loadAndBorrow(() => book);
    assert.equal(book.copies, copies);
    assert.equal(await pending, decision);
    assert.equal(book.copies, after);
  }
});

test("Aktarım. Okuma hatası stok kararı üretmez", async () => {
  const failure = new Error("Okuma hatası");
  await assert.rejects(loadAndBorrow(async () => { throw failure; }),
    error => error === failure);
});
