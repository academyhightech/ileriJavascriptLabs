import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { createDemo } from "./B11.server.mjs";

test("Yanıt yarışı", async t => {
  const server = await createDemo();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server[Symbol.asyncDispose]());
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const url = "http://127.0.0.1:" + server.address().port;
  const panel = page.getByRole("region", { name: "Yanıt yarışı" });
  const input = panel.getByLabel("Salon sayısı");
  const output = panel.locator("output");
  const completed = n => panel.getByText("Tamamlanan: " + n, { exact: true }).waitFor();

  function intercepted(held) {
    return Promise.race([
      held.promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("İstek yakalanmadı")), 5000).unref())
    ]);
  }

  for (const status of [200, 500]) {
    await t.test("Geç gelen " + status + " son sonucu değiştirmez", async () => {
      await page.goto(url);
      const held = Promise.withResolvers();
      await page.route("**/report?n=7", route => held.resolve(route), { times: 1 });
      await input.press("Enter");
      await panel.getByText("Taranıyor…").waitFor();
      const route = await intercepted(held);
      await input.fill("5");
      await input.press("Enter");
      await completed(1);
      const expected = "5 salondan 2 tanesi uygun.";
      assert.equal(await output.textContent(), expected);
      await route.fulfill({ status, json: { scanned: 7, suitable: 4 } });
      await completed(2);
      assert.equal(await output.textContent(), expected);
    });
  }

  await t.test("Eski yanıt önce gelirse bekleme sürer", async () => {
    await page.goto(url);
    await page.evaluate(() => {
      const requests = new Map();
      window.fetch = url => new Promise(resolve => {
        requests.set(url, resolve);
      });
      window.answer = (scanned, suitable) => {
        requests.get("/report?n=" + scanned)(Response.json({ scanned, suitable }));
      };
    });
    await input.press("Enter");
    await panel.getByText("Taranıyor…").waitFor();
    await input.fill("5");
    await input.press("Enter");
    await panel.getByText("Son gönderilen: 5").waitFor();
    await page.evaluate(() => window.answer(7, 4));
    await completed(1);
    assert.equal(await output.textContent(), "Taranıyor…");
    await page.evaluate(() => window.answer(5, 2));
    await completed(2);
    assert.equal(await output.textContent(), "5 salondan 2 tanesi uygun.");
  });

  await t.test("Kaldırılan panelin yanıtı yeni panele yazılmaz", async () => {
    await page.goto(url);
    const held = Promise.withResolvers();
    await page.route("**/report?n=7", route => held.resolve(route), { times: 1 });
    await input.press("Enter");
    await panel.getByText("Taranıyor…").waitFor();
    const route = await intercepted(held);
    await panel.getByRole("button", { name: "Paneli kaldır" }).click();
    await input.waitFor({ state: "detached" });
    await panel.getByRole("button", { name: "Paneli aç" }).click();
    const finished = page.waitForEvent("requestfinished", req => req.url().endsWith("?n=7"));
    await route.continue();
    await finished;
    await input.fill("5");
    await input.press("Enter");
    await completed(1);
    assert.equal(await output.textContent(), "5 salondan 2 tanesi uygun.");
  });

  for (const name of ["react", "vue", "angular"]) {
    await t.test(name + " beklerken ikinci gönderimi durdurur", async () => {
      await page.goto(url);
      const form = page.locator("#" + name + " form");
      await form.waitFor();
      await page.evaluate(() => {
        const original = window.fetch;
        window.calls = 0;
        const gate = Promise.withResolvers();
        window.release = gate.resolve;
        window.fetch = async (...args) => {
          window.calls++;
          await gate.promise;
          return original(...args);
        };
      });
      await form.getByLabel("Salon sayısı").press("Enter");
      await form.getByText("Taranıyor…").waitFor();
      const calls = await form.evaluate(element => {
        element.requestSubmit();
        window.release();
        return window.calls;
      });
      assert.equal(calls, 1);
      await form.getByText("7 salondan 4 tanesi uygun.").waitFor();
    });
  }

  await t.test("Klavye, metin ve yeniden bağlama", async () => {
    await page.goto(url);
    const text = '<b>7</b><img src=x onerror="window.__xss=1">' + "x".repeat(260);
    await input.fill(text);
    await input.press("Tab");
    assert.equal(await panel.getByRole("button", { name: "Tara", exact: true })
      .evaluate(button => button === document.activeElement), true);
    await page.keyboard.press("Enter");
    await completed(1);
    await panel.getByText("Son gönderilen: " + text, { exact: true }).waitFor();
    assert.equal(await panel.locator("b, img, script").count(), 0);
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
    await panel.getByRole("button", { name: "Paneli kaldır" }).press("Enter");
    await input.waitFor({ state: "detached" });
    await panel.getByRole("button", { name: "Paneli aç" }).press("Enter");
    await completed(0);
    assert.equal(await output.getAttribute("aria-live"), "polite");
    assert.equal(await input.inputValue(), "7");
    assert.equal(await output.textContent(), "Henüz tarama yapılmadı.");
  });
  assert.deepEqual(errors, []);
});
