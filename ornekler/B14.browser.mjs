import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { service } from "./B14.mjs";

test("Gişe", { timeout: 60000 }, async t => {
  const written = Promise.withResolvers();
  const release = Promise.withResolvers();
  let delay = false;
  const server = service(":memory:", { afterWrite(row) {
    if (!delay) return;
    written.resolve(row.used);
    return release.promise;
  } });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { release.resolve(); return server[Symbol.asyncDispose](); });
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const url = "http://127.0.0.1:" + server.address().port;
  async function panel(t) {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
    t.after(() => page.close());
    page.setDefaultTimeout(8000);
    await page.goto(url);
    await page.locator("progress").first().waitFor();
    return page;
  }

  await t.test("Salonu süz, klavyeyle ayır ve ikinci talebi reddet", async t => {
    const page = await panel(t);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
    await page.fill("#minimum", "5");
    assert.deepEqual(await page.locator("li").allTextContents(), ["B · 12/32 dolu"]);
    await page.fill("#minimum", "0");
    await page.press("#count", "Enter");
    await page.getByText("Rezervasyon kaydedildi.").waitFor();
    await page.getByText("A · 24/24 dolu").waitFor();
    await page.click("#submit");
    await page.getByText("Yeterli yer yok.").waitFor();
  });

  await t.test("Kesinleşen işlem iptalden sonra da görünür", async t => {
    const page = await panel(t);
    delay = true;
    try {
      await page.selectOption("#room", "B");
      await page.click("#submit");
      assert.equal(await written.promise, 16);
      assert.equal(await page.isDisabled("#submit"), true);
      await page.click("#cancel");
      await page.getByText(/Bekleme iptal edildi/).waitFor();
      await page.getByText("B · 16/32 dolu").waitFor();
    } finally {
      delay = false;
      release.resolve();
    }
  });

  await t.test("500 yanıtı ve salon adı HTML olarak yorumlanmaz", async t => {
    const page = await panel(t);
    await page.route("**/reservations", route => route.fulfill({ status: 500, body: "<b>özel</b>" }));
    await page.route("**/rooms", route => route.fulfill({
      json: [{ id: "<b>Salon</b>", capacity: 24, used: 5 }]
    }));
    await page.click("#submit");
    await page.getByText(/Yanıt doğrulanamadı/).waitFor();
    await page.getByText("<b>Salon</b> · 5/24 dolu").waitFor();
    assert.equal(await page.locator("b").count(), 0);
    assert.equal(await page.isEnabled("#submit"), true);
  });

  await t.test("Bir milyon kayıt taranırken filtre güncellenir", async t => {
    const page = await panel(t);
    const samples = [];
    for (let i = 0; i < 5; i++) {
      const sample = await page.evaluate(() => new Promise(resolve => {
        const field = document.querySelector("#minimum");
        const summary = document.querySelector("#summary");
        const watch = new MutationObserver(() => {
          if (!summary.textContent.startsWith("100000 ")) return;
          watch.disconnect();
          const start = performance.now();
          setTimeout(() => {
            field.value = "10";
            field.dispatchEvent(new Event("input"));
            resolve({
              ms: performance.now() - start,
              pending: document.querySelector("#report").disabled,
              visible: document.querySelectorAll("li").length
            });
          }, 0);
        });
        watch.observe(summary, { childList: true });
        document.querySelector("#report").click();
      }));
      assert.equal(sample.visible, 1);
      samples.push(sample);
      await page.getByText(/200000 örnek kayıtta/).waitFor();
      await page.fill("#minimum", "0");
    }
    assert.ok(samples.some(s => s.pending));
    t.diagnostic(JSON.stringify(samples));
  });
});
