import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import ts from "typescript";
import { probe } from "./EkC.ortam.mjs";

test("Aynı hesap üç ortamda çalışır, yalnızca sayfa bir HTML öğesi üretir", { timeout: 30000 }, async t => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const [worker] = await Promise.all([
    page.waitForEvent("worker", { timeout: 5000 }),
    page.evaluate(() => {
      globalThis.demoWorkerUrl = URL.createObjectURL(new Blob([""], { type: "text/javascript" }));
      globalThis.demoWorker = new Worker(globalThis.demoWorkerUrl);
    })
  ]);
  const results = [await probe(), await page.evaluate(probe), await worker.evaluate(probe)];
  await page.evaluate(() => {
    globalThis.demoWorker.terminate();
    URL.revokeObjectURL(globalThis.demoWorkerUrl);
  });
  t.diagnostic("Node.js " + process.version + " · Chrome " + browser.version());
  for (const [index, name] of ["Node.js", "Sayfa", "İşçi"].entries()) {
    t.diagnostic(name + " " + JSON.stringify(results[index]));
  }
  const common = { remaining: 4, text: null, fetch: "function" };
  assert.deepEqual(results, [common, { ...common, text: "4" }, common]);
});

test("ES2022 hedefi sabitken yalnızca tür bildirimleri değişir", t => {
  const file = fileURLToPath(new URL("./EkC.koltuk.ts", import.meta.url));
  t.diagnostic("TypeScript " + ts.version);
  const reports = [2022, 2024].map(year => {
    const program = ts.createProgram([file], {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
      strict: true, noEmit: true, types: [], lib: ["lib.es" + year + ".d.ts", "lib.dom.d.ts"]
    });
    const diagnostics = ts.getPreEmitDiagnostics(program);
    for (const item of diagnostics) {
      t.diagnostic("ES" + year + " TS" + item.code + " " + ts.flattenDiagnosticMessageText(item.messageText, " "));
    }
    if (!diagnostics.length) t.diagnostic("ES" + year + " · Tanı yok");
    return diagnostics;
  });
  assert.deepEqual(reports.map(items => items.map(d => d.code)), [[2550], []]);
  const [missing] = reports[0];
  assert.equal(missing.file.fileName, file.replaceAll("\\", "/"));
  assert.match(String(missing.messageText), /withResolvers/);
});
