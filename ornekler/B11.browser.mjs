import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { createDemo } from "./B11.server.mjs";

test("Üç panel aynı hizmetle çalışır", async t => {
  const server = await createDemo();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server[Symbol.asyncDispose]());
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", error => { errors.push(error.message); console.error(error.message); });
  await page.goto("http://127.0.0.1:" + server.address().port);
  for (const name of ["react", "vue", "angular"]) {
    await t.test(name, async () => {
      const panel = page.locator("#" + name);
      const input = panel.getByLabel("Salon sayısı");
      const button = panel.getByRole("button");
      async function check(n, expected) {
        await input.fill(n);
        await input.press("Enter");
        await panel.getByText(expected, { exact: true }).waitFor();
        assert.equal(await button.isEnabled(), true);
      }
      await check("7", "7 salondan 4 tanesi uygun.");
      await check("7x", "1 ile 100 000 arasında bir tam sayı girin.");
      const paused = Promise.withResolvers();
      await page.route("**/report?n=9", async route => {
        await paused.promise;
        await route.fulfill({ json: { scanned: 9, suitable: 10 } });
      }, { times: 1 });
      await input.fill("9");
      await button.click();
      try {
        await panel.getByText("Taranıyor…").waitFor();
        assert.equal(await button.isDisabled(), true);
        assert.equal(await input.evaluate(el => el.readOnly), true);
      } finally {
        paused.resolve();
      }
      await panel.getByText("Rapor alınamadı. Yeniden deneyin.").waitFor();
      await check("5", "5 salondan 2 tanesi uygun.");
    });
  }
  assert.deepEqual(errors, []);
});
