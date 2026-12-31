import test from "node:test";
import assert from "node:assert/strict";
import { tickets, labels, readUntil, writeSlowly } from "./B04.akis.mjs";

test("Üçüncü numarada durunca üreteç kapanır", () => {
  const cursor = tickets();
  const seen = [];
  for (const n of cursor) {
    seen.push(n);
    if (seen.length === 3) break;
  }
  assert.deepEqual(seen, [1n, 2n, 3n]);
  assert.equal(cursor.next().done, true);
});

test("C’de durunca dört bayt, üç kayıt ve tek kapanış görülür", async () => {
  assert.deepEqual(await readUntil("C"), {
    seen: ["A", "B", "C"], bytes: 4, rows: 3, closed: 1
  });
});

test("Bulunmayan salon için kaynak tükenir", async () => {
  assert.deepEqual(await readUntil("X"), {
    seen: ["A", "B", "C", "D"], bytes: 4, rows: 4, closed: 1
  });
});

test("Eşzamansız üreteç ikinci parça istenmeden kapanır", async () => {
  const log = { bytes: 0, rows: 0, closed: 0 };
  let closed = 0;
  async function* parts() {
    try {
      yield Buffer.from("ABC");
      assert.fail("İkinci parça istendi");
    } finally {
      closed++;
    }
  }
  for await (const name of labels(parts(), log)) {
    if (name === "C") break;
  }
  assert.equal(closed, 1);
  assert.deepEqual(log, { bytes: 3, rows: 3, closed: 1 });
});

test("Bir baytlık eşikte B ilk drain olayını bekler", async () => {
  assert.deepEqual(await writeSlowly(), [
    "A false", "bitti A", "drain", "B false", "bitti B", "drain"
  ]);
});

test("Üç baytlık eşikte iki bilet de drain beklemeden kabul edilir", async () => {
  assert.deepEqual(await writeSlowly(3), [
    "A true", "B true", "bitti A", "bitti B"
  ]);
});

test("Kaynak hatası tüketiciye ulaşır ve temizlik bir kez yapılır", async () => {
  const log = { bytes: 0, rows: 0, closed: 0 };
  async function* broken() {
    yield Buffer.from("A");
    throw new Error("Bağlantı koptu");
  }
  const cursor = labels(broken(), log);
  assert.equal((await cursor.next()).value, "A");
  await assert.rejects(cursor.next(), /Bağlantı koptu/);
  assert.deepEqual(log, { bytes: 1, rows: 1, closed: 1 });
});
