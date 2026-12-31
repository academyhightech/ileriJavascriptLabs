import test from "node:test";
import assert from "node:assert/strict";
import { measure } from "./B07.mjs";
import { byMode, report } from "./B08.mjs";

test("Arşiv satırını vermekle satırı döndüren işlevi vermek farklıdır", async () => {
  const row = { total: 7, hits: 3 };
  await assert.rejects(report(7, row), TypeError);
  assert.deepEqual(await report(7, () => row), { scanned: 7, suitable: undefined });
});

test("İki tasarım da gerçek hesapla aynı raporu verir", async () => {
  for (const [n, suitable] of [[1, 1], [5, 2], [7, 4]]) {
    const expected = { scanned: n, suitable };
    assert.deepEqual(await byMode(n, "main"), expected);
    assert.deepEqual(await report(n, measure), expected);
  }
});

test("Rapor, verilen işlevi bir kez çağırır ve sonucunu kullanır", async () => {
  const calls = [];
  const result = await report(7, async n => {
    calls.push(n);
    return { count: 3 };
  });
  assert.deepEqual(calls, [7]);
  assert.deepEqual(result, { scanned: 7, suitable: 3 });
});

test("İşçi hatası boş rapora dönüşmez", async () => {
  const failure = new Error("İşçi çalışmadı");
  await assert.rejects(report(7, async () => { throw failure; }),
    error => error === failure);
});

test("Gerçek hesabın sınır denetimi ve yöntem seçimi korunur", async () => {
  await assert.rejects(report(0, measure), RangeError);
  await assert.rejects(byMode(0, "main"), RangeError);
  await assert.rejects(byMode(7, "other"), RangeError);
});
