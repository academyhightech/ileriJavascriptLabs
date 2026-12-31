import test from "node:test";
import assert from "node:assert/strict";
import { readAnswers, readForRequest } from "./B10.lab.ts";

test("İstenen sayı ve uygun salon sayısı korunur", () => {
  const value = { scanned: 7, suitable: 4, extra: true };
  assert.deepEqual(readForRequest(7, value), { scanned: 7, suitable: 4 });
});

test("Geçerli ama farklı boyuttaki rapor ile bozuk rapor ayrılır", () => {
  assert.throws(() => readForRequest(7, { scanned: 5, suitable: 2 }),
    /Salon sayısı istekle uyuşmuyor/);
  assert.throws(() => readForRequest(7, { scanned: 5, suitable: 6 }),
    /Rapor değerleri geçersiz/);
});

test("Sıfır uygun salon eksik alan değildir", () => {
  assert.deepEqual(readForRequest(7, { scanned: 7, suitable: 0 }),
    { scanned: 7, suitable: 0 });
  assert.throws(() => readForRequest(7, { scanned: 7 }), TypeError);
});

test("Boş sınav, kısmi yanıt ve tam on yanıt kabul edilir", () => {
  for (const [correct, wrong] of [[0, 0], [3, 2], [8, 2], [0, 10], [10, 0]]) {
    assert.deepEqual(readAnswers({ correct, wrong }), { correct, wrong });
  }
});

test("Geçerli JSON, toplam sınırını veya tür kuralını ihlal edebilir", () => {
  for (const raw of ['{"correct":8,"wrong":3}', '{"correct":8,"wrong":"2"}']) {
    assert.throws(() => readAnswers(JSON.parse(raw)), RangeError);
  }
});

test("Eksik, kesirli, negatif ve sonlu olmayan değerler reddedilir", () => {
  for (const value of [null, {}, { correct: 0 }, { wrong: 0 }]) {
    assert.throws(() => readAnswers(value), TypeError);
  }
  for (const bad of [-1, 0.5, NaN, Infinity, "0", null]) {
    assert.throws(() => readAnswers({ correct: bad, wrong: 0 }), RangeError);
    assert.throws(() => readAnswers({ correct: 0, wrong: bad }), RangeError);
  }
});

test("İki sınav alanı da kayda ait olmalı", () => {
  for (const row of [{ correct: 8 }, { wrong: 2 }]) {
    const value = Object.assign(Object.create({ correct: 8, wrong: 2 }), row);
    assert.throws(() => readAnswers(value), TypeError);
  }
});
