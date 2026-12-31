import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { describe as js } from "./B10.gecis.mjs";
import { describe as ts, readReport } from "./B10.ts";

function check(enabled) {
  return spawnSync(process.execPath, [
    "node_modules/typescript/bin/tsc", "--allowJs", "--checkJs", String(enabled),
    "--strict", "--noEmit", "--skipLibCheck", "--target", "es2022",
    "--module", "nodenext", "--pretty", "false", "B10.gecis.hata.mjs"
  ], { cwd: import.meta.dirname, encoding: "utf8" });
}

test("Aynı JavaScript çağrısında checkJs açılınca yalnız TS2322 çıkar", () => {
  const before = check(false);
  assert.equal(before.status, 0, before.stderr || before.stdout);
  const after = check(true);
  assert.equal(after.status, 2, after.stderr || after.stdout);
  assert.deepEqual(after.stdout.match(/TS\d+/g), ["TS2322"]);
  assert.match(after.stdout, /B10\.gecis\.hata\.mjs\(3,\d+\)/);
});

test("Geçiş boyunca sıfır, ara değer ve üst sınır aynı metni verir", () => {
  for (const suitable of [0, 4, 7]) {
    const report = readReport({ scanned: 7, suitable });
    const expected = "7 salondan " + suitable + " tanesi uygun.";
    assert.equal(js(report), expected);
    assert.equal(ts(report), expected);
  }
});

test("Ekranda gizlenen tür farkını girişte readReport yakalar", () => {
  const input = JSON.parse('{"scanned":7,"suitable":"4"}');
  assert.equal(js(input), js({ scanned: 7, suitable: 4 }));
  assert.throws(() => readReport(input), RangeError);
  assert.throws(() => readReport({ scanned: 7, suitable: 8 }), RangeError);
});
