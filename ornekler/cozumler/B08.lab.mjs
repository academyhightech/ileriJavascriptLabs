import test from "node:test";
import assert from "node:assert/strict";
import { measure } from "../B07.mjs";
import { offload } from "../B07.page.mjs";
import { report } from "../B08.report.mjs";

const rows = [
  { day: "2026-12-28", scanned: 7, count: 3 },
  { day: "2026-12-29", scanned: 7, count: 4 },
  { day: "2026-12-30", scanned: 7, count: 0 }
];

function read(day, n) {
  const row = rows.find(r => r.day === day && r.scanned === n);
  if (!row) throw new RangeError("Kayıt bulunamadı");
  return { count: row.count };
}

function forDay(day, read) {
  return n => read(day, n);
}

async function byModeWithArchive(n, mode, day) {
  let result;
  if (mode === "main") result = measure(n);
  else if (mode === "worker") result = await offload(n);
  else if (mode === "archive") result = read(day, n);
  else throw new RangeError("Bilinmeyen tarama yöntemi");
  return { scanned: n, suitable: result.count };
}

const designs = [
  (day, n) => byModeWithArchive(n, "archive", day),
  (day, n) => report(n, forDay(day, read))
];

test("Aynı büyüklükte iki tarama tarihle ayrılır", async () => {
  for (const run of designs) {
    for (const [day, suitable] of [["2026-12-28", 3], ["2026-12-29", 4]]) {
      assert.deepEqual(await run(day, 7), { scanned: 7, suitable });
    }
  }
});

test("Sıfır geçerli bir sonuçtur", async () => {
  for (const run of designs) {
    assert.deepEqual(await run("2026-12-30", 7), { scanned: 7, suitable: 0 });
  }
});

test("Eksik gün ve yanlış salon sayısı ayrı ayrı reddedilir", async () => {
  for (const run of designs) {
    await assert.rejects(run("2026-12-27", 7), /Kayıt bulunamadı/);
    await assert.rejects(run("2026-12-28", 6), /Kayıt bulunamadı/);
  }
});

test("Yeni dal ana hesabı ve bilinmeyen yöntem hatasını korur", async () => {
  assert.deepEqual(await byModeWithArchive(7, "main"), { scanned: 7, suitable: 4 });
  await assert.rejects(byModeWithArchive(7, "other"), /Bilinmeyen/);
});

const basic = correct => 4 * correct;
const penalty = (correct, wrong) => 4 * correct - wrong;

function scorecard(correct, wrong, score) {
  return { correct, wrong, points: score(correct, wrong) };
}

test("İki yöntem aynı cetvelde farklı puan verir", () => {
  for (const [score, points] of [[basic, 32], [penalty, 30]]) {
    assert.deepEqual(scorecard(8, 2, score), { correct: 8, wrong: 2, points });
  }
});

test("Cetvel iki girdiyi sırayla bir kez iletir ve dönen puanı kullanır", () => {
  const calls = [];
  const result = scorecard(8, 2, (...args) => {
    calls.push(args);
    return 17;
  });
  assert.deepEqual(calls, [[8, 2]]);
  assert.deepEqual(result, { correct: 8, wrong: 2, points: 17 });
});
