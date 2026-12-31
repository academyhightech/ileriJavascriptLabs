import test from "node:test";
import assert from "node:assert/strict";
import { describe, readReport } from "./B10.ts";

test("Sıfır, tam doluluk ve üst sınır", () => {
  for (const [scanned, suitable] of [[1, 0], [1, 1], [100000, 100000]]) {
    assert.deepEqual(readReport({ scanned, suitable, extra: 1 }), { scanned, suitable });
  }
  assert.equal(describe(readReport({ scanned: 7, suitable: 4 })), "7 salondan 4 tanesi uygun.");
});

test("Eksik alanlar ve hata gövdeleri", () => {
  for (const value of [null, [], 7, { suitable: 4 }, { scanned: 7 }, { error: "INVALID_N" }])
    assert.throws(() => readReport(value), TypeError);
});

test("Yanlış tür, kesir ve olanaksız sayılar", () => {
  for (const [scanned, suitable] of [[7, "4"], ["7", 4], [0, 0], [100001, 0],
    [7, 8], [7, -1], [7, 0.5], [1.5, 1], [NaN, 0], [7, Infinity]])
    assert.throws(() => readReport({ scanned, suitable }), RangeError);
});
