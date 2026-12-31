import { test } from "node:test";
import assert from "node:assert/strict";
import { measure } from "./B09.aktar.mjs";

test("Hazır işçi iki yolda da aynı uzunluğu ve uç değerleri bildirir", async () => {
  const { startupMs, rows } = await measure([16, 65536]);
  assert.ok(Number.isFinite(startupMs) && startupMs >= 0);
  assert.equal(rows.length, 40);
  for (const row of rows) {
    assert.equal(row.received, row.size);
    assert.equal(row.sum, 10);
    assert.ok(Number.isFinite(row.ms) && row.ms >= 0);
  }
});

test("Kopya gönderende kalır, aktarım tamponu ayırır", async () => {
  const { rows } = await measure([1024]);
  for (let i = 0; i < 10; i++) {
    const pair = rows.filter(row => row.round === i + 1);
    assert.deepEqual(pair.map(r => r.transfer), [i % 2 === 1, i % 2 === 0]);
    for (const row of pair) assert.equal(row.remaining, row.transfer ? 0 : 1024);
  }
});
