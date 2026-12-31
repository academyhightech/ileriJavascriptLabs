import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { server } from "./B07.server.mjs";

test("Kopya kalır, aktarılan tampon ayrılır", { timeout: 15000 }, async t => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server[Symbol.asyncDispose]());
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:" + server.address().port);
  const result = await page.evaluate(async () => {
    const { compare } = await import("./B07.aktar.mjs");
    return compare();
  });
  const records = [["Şile", "3"], ["İzmir", "1"]];
  assert.deepEqual(result, [
    { transfer: false, sizes: [1, 16], records },
    { transfer: true, sizes: [0, 0], records }
  ]);
  const failed = await page.evaluate(async () => {
    const { sendRows } = await import("./B07.aktar.mjs");
    const buffer = Uint8Array.of(0xc5).buffer;
    try {
      await sendRows([buffer], true);
      return null;
    } catch (error) {
      return [error.name, buffer.byteLength];
    }
  });
  assert.deepEqual(failed, ["TypeError", 0]);
});
