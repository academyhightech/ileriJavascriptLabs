import { test } from "node:test";
import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { rows } from "./B07.csv.mjs";

test("Her bayt sınırında aynı iki kayıt çıkar", async () => {
  const bytes = new TextEncoder().encode("Şile;3\r\nİzmir;1");
  for (let i = 0; i <= bytes.length; i++) {
    const parts = [bytes.slice(0, i), bytes.slice(i)];
    assert.deepEqual(await Array.fromAsync(rows(parts)),
      [["Şile", "3"], ["İzmir", "1"]]);
  }
});

test("Yarım UTF-8 dizisi akış bittiğinde reddedilir", async () => {
  await assert.rejects(Array.fromAsync(rows([Uint8Array.of(0xc5)])), TypeError);
});

test("Boş akış ve son satır sonu fazladan kayıt üretmez", async () => {
  assert.deepEqual(await Array.fromAsync(rows([])), []);
  const data = new TextEncoder().encode("A;1\n");
  assert.deepEqual(await Array.fromAsync(rows([data])), [["A", "1"]]);
  const tail = new TextEncoder().encode("A;1\r");
  assert.deepEqual(await Array.fromAsync(rows([tail])), [["A", "1"]]);
});

test("Üçer baytlık okumalarla beş turun on kaydı gelir", async () => {
  const url = new URL("./B07.olcum.csv", import.meta.url);
  const stream = createReadStream(url, { highWaterMark: 3 });
  const [header, ...data] = await Array.fromAsync(rows(stream));
  assert.equal(header.length, 8);
  assert.equal(data.length, 10);
  for (const row of data) {
    assert.equal(row.length, 8);
    assert.equal(row[3], "40000000");
  }
});
