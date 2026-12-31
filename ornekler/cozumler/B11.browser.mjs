import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { createDemo } from "../B11.server.mjs";

test("Tarama geçmişi ve sınav formları", async t => {
  const server = await createDemo(true);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  let browser;
  t.after(async () => {
    try {
      await browser?.close();
    } finally {
      await server[Symbol.asyncDispose]();
    }
  });
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("http://127.0.0.1:" + server.address().port);
  const names = ["react", "vue", "angular"];
  const seven = "7 salondan 4 tanesi uygun.";
  const five = "5 salondan 2 tanesi uygun.";
  const history = name => page.locator("#" + name + " .history span");
  for (const name of names) {
    await t.test(name, async () => {
      const panel = page.locator("#" + name);
      const input = panel.getByLabel("Salon sayısı");
      const button = panel.getByRole("button");
      const others = names.filter(other => other !== name);
      const snapshot = () => Promise.all(others.map(other => history(other).innerText()));
      const before = await snapshot();
      async function check(current, last) {
        await panel.locator("output").getByText(current, { exact: true }).waitFor();
        assert.equal(await history(name).innerText(), last);
        assert.deepEqual(await snapshot(), before);
      }
      await check("Henüz tarama yapılmadı.", "Yok");
      await input.fill("7");
      await input.press("Enter");
      await check(seven, seven);
      await input.fill("7x");
      await button.click();
      await check("1 ile 100 000 arasında bir tam sayı girin.", seven);
      await page.route("**/report?n=8", route =>
        route.fulfill({ json: { scanned: 5, suitable: 2 } }), { times: 1 });
      await input.fill("8");
      await button.click();
      await check("Rapor alınamadı. Yeniden deneyin.", seven);
      const gate = Promise.withResolvers();
      await page.route("**/report?n=5", async route => {
        await gate.promise;
        await route.continue();
      }, { times: 1 });
      await input.fill("5");
      await button.click();
      try {
        await check("Taranıyor…", seven);
        assert.ok(await button.isDisabled());
        assert.ok(await input.evaluate(el => el.readOnly));
        for (const other of others) assert.ok(await page.locator("#" + other + " button").isEnabled());
      } finally {
        gate.resolve();
      }
      await check(five, five);
      assert.ok(await button.isEnabled());
    });
  }
  for (const name of ["react", "vue"]) {
    await t.test(name + " sınavı", async () => {
      const form = page.locator("#" + name + "-grade");
      const invalid = "İki tam sayı girin. Toplam en fazla 10 olabilir.";
      for (const [a, b, text] of [
        ["8", "2", "Puan: 30 · Boş: 0"], ["8", "3", invalid],
        ["", "0", invalid], ["0", "0", "Puan: 0 · Boş: 10"]
      ]) {
        await form.getByLabel("Doğru").fill(a);
        await form.getByLabel("Yanlış").fill(b);
        await form.getByRole("button").click();
        assert.equal(await form.locator("output").innerText(), text);
      }
    });
  }
  assert.deepEqual(errors, []);
});
