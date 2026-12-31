import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readReport } from "./B10.ts";
import { count, label } from "./B10.sonuc.ts";

for (const key of ["suitable", "scanned"]) {
  test("Miras alınan alan reddedilir: " + key, () => {
    const own = { scanned: 7, suitable: 4 };
    const value = Object.assign(Object.create(own), own);
    delete value[key];
    assert.equal(key in value, true);
    assert.throws(() => readReport(value), TypeError);
    value[key] = own[key];
    assert.deepEqual(readReport(value), own);
  });
}

test("Sıfır korunur, sayaçta yalnızca uygun sayı bulunur", () => {
  const result = count({ scanned: 7, suitable: 0, extra: true });
  assert.deepEqual(result, { kind: "ok", data: { suitable: 0 } });
  assert.equal(label(result), "Uygun: 0");
});

test("Eksik alan ve geçersiz sayı farklı iletiler üretir", () => {
  assert.equal(label(count({ scanned: 7 })), "Rapor alanları eksik");
  assert.equal(label(count({ scanned: 7, suitable: 8 })), "Rapor değerleri geçersiz");
});

test("Beklenmeyen hata gizlenmez", () => {
  const failure = new Error("okunamadı");
  assert.throws(() => count({ scanned: 7, get suitable() { throw failure; } }),
    error => error === failure);
});

for (const [file, code] of [
  ["B10.hata.ts", "TS2322"],
  ["cozumler/B10.hata.ts", "TS2322"],
  ["B10.eksik.ts", "TS2345"]
]) {
  test(file + " yalnızca " + code + " üretir", () => {
    const run = spawnSync(process.execPath, [
      "node_modules/typescript/bin/tsc", "--strict", "--noEmit", "--target", "es2022",
      "--module", "nodenext", "--allowImportingTsExtensions", "--skipLibCheck",
      "--pretty", "false", file
    ], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8" });
    assert.equal(run.status, 2, run.stderr || run.stdout);
    assert.deepEqual(run.stdout.match(/TS\d+/g), [code], run.stdout);
    assert.ok(run.stdout.replaceAll("\\", "/").startsWith(file + "("), run.stdout);
    if (code === "TS2345") assert.match(run.stdout, /loading.*never/);
  });
}
