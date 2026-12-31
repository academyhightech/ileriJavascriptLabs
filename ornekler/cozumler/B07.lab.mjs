import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { countFits } from "../B07.mjs";
import { countPassed } from "./B07.sinav.mjs";

function expected(n) {
  return 2 * Math.floor(n / 5) + Math.min(n % 5, 2);
}

test("1. Tam ve eksik beşliler bağımsız hesapla uyuşur", () => {
  for (let n = 1; n <= 101; n++) assert.equal(countFits(n), expected(n));
  for (const n of [100_000_000, 200_000_000]) {
    assert.equal(countFits(n), expected(n));
  }
});

function summarize(values) {
  if (values.length !== 5 || values.some(v => !Number.isFinite(v) || v < 0)) {
    throw new RangeError("Beş geçerli ölçüm gerekli");
  }
  const sorted = values.toSorted((a, b) => a - b);
  return [sorted[0], sorted[2], sorted[4]];
}

test("2. Eksik gözlem sıfır yerine geçmez", () => {
  assert.deepEqual(summarize([10, 2, 0, 12, 3]), [0, 3, 12]);
  for (const row of [[1, 2, 3, 4], [1, 2, 3, 4, null], [1, 2, 3, 4, NaN]]) {
    assert.throws(() => summarize(row), RangeError);
  }
});

const csv = await readFile(new URL("../B07.olcum.csv", import.meta.url), "utf8");
const rows = csv.trim().split(/\r?\n/).slice(1).map(line => {
  const [round, method, n, count, ...fields] = line.split(";");
  const times = fields.map(v => v.trim() ? Number(v.replace(",", ".")) : null);
  return { round: Number(round), method, n: Number(n), count: Number(count), times };
});

test("3. Her tur aynı sayıda salonu iki yöntemle tarar", () => {
  assert.equal(rows.length, 10);
  for (let i = 1; i <= 5; i++) {
    const pair = rows.filter(row => row.round === i);
    assert.deepEqual(pair.map(r => r.method), i % 2 ? ["ana", "isci"] : ["isci", "ana"]);
    for (const row of pair) {
      assert.equal(row.n, 100_000_000);
      assert.equal(row.count, expected(row.n));
      assert.equal(row.times.length, 4);
    }
  }
});

test("3. Kayıtlı ölçümlerde dört ortanca ve tıklama aralığı", () => {
  for (const [method, medians, clicks] of [
    ["ana", [95.9, 96, 96.9, 55.7], [32.1, 55.7, 79.3]],
    ["isci", [83.9, 91.5, 16.8, 0.3], [0.2, 0.3, 0.4]]
  ]) {
    const group = rows.filter(r => r.method === method);
    const summaries = medians.map((_, i) => summarize(group.map(r => r.times[i])));
    assert.deepEqual(summaries.map(s => s[1]), medians);
    assert.deepEqual(summaries[3], clicks);
  }
});

test("Sınavda 60 puan başarıya dahildir", () => {
  for (const [n, passed] of [[60, 0], [61, 1], [101, 41], [102, 41], [202, 82]]) {
    assert.equal(countPassed(n), passed);
  }
});

test("Sınavda geçersiz kayıt sayıları reddedilir", () => {
  for (const n of [0, -1, 1.5, "101", NaN, 200_000_001]) {
    assert.throws(() => countPassed(n), RangeError);
  }
});
