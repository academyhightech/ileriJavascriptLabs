import test from "node:test";
import assert from "node:assert/strict";
import { countFits } from "./B07.mjs";

test("İlk iki salon uygun, sonraki üçü yetersiz", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(countFits), [1, 2, 2, 2, 2, 3]);
});

test("Tam ve eksik gruplar", () => {
  for (const n of [10, 101, 102, 999, 100_000_000]) {
    assert.equal(countFits(n), 2 * Math.floor(n / 5) + Math.min(n % 5, 2));
  }
});

test("Geçersiz boyutlar reddedilir", () => {
  for (const n of [0, -1, 2.5, NaN, 200_000_001]) {
    assert.throws(() => countFits(n), RangeError);
  }
});
