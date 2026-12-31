import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { createDemo } from "./B11.server.mjs";

test("Bir panel beklerken diğer iki panel tarama yapabilir", async t => {
  const server = await createDemo();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server[Symbol.asyncDispose]());
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const names = ["react", "vue", "angular"];
  for (const name of names) {
    await t.test(name, async t => {
      const page = await browser.newPage();
      t.after(() => page.close());
      page.setDefaultTimeout(5000);
      await page.goto("http://127.0.0.1:" + server.address().port);
      const held = Promise.withResolvers();
      await page.route("**/report?n=9", async route => {
        await held.promise;
        await route.fulfill({ json: { scanned: 7, suitable: 4 } });
      });
      function panel(id) {
        const root = page.locator("#" + id);
        const input = root.getByLabel("Salon sayısı");
        const button = root.getByRole("button");
        return {
          async send(n) {
            await input.fill(n);
            await button.click();
          },
          async check(text, busy = false) {
            await root.getByText(text, { exact: true }).waitFor();
            assert.equal(await button.isDisabled(), busy);
            assert.equal(await input.evaluate(el => el.readOnly), busy);
          }
        };
      }
      const slow = panel(name);
      const others = names.filter(id => id !== name).map(panel);
      await slow.check("Henüz tarama yapılmadı.");
      try {
        await slow.send("9");
        await slow.check("Taranıyor…", true);
        for (const other of others) {
          await other.send("5");
          await other.check("5 salondan 2 tanesi uygun.");
        }
        await slow.check("Taranıyor…", true);
      } finally {
        held.resolve();
      }
      await slow.check("Rapor alınamadı. Yeniden deneyin.");
      await slow.send("7");
      await slow.check("7 salondan 4 tanesi uygun.");
      for (const other of others) await other.check("5 salondan 2 tanesi uygun.");

      await slow.send("7x");
      await slow.check("1 ile 100 000 arasında bir tam sayı girin.");
      for (const [label, respond] of [
        ["HTTP 500", route => route.fulfill({ status: 500, json: { scanned: 7, suitable: 4 } })],
        ["Ağ kesintisi", route => route.abort("failed")],
        ["Bozuk JSON", route => route.fulfill({ body: "{" })],
        ["Eksik alan", route => route.fulfill({ json: { scanned: 7 } })]
      ]) {
        await t.test(label, async () => {
          await page.route("**/report?n=7", respond, { times: 1 });
          await slow.send("7");
          await slow.check("Rapor alınamadı. Yeniden deneyin.");
          await slow.send("7");
          await slow.check("7 salondan 4 tanesi uygun.");
        });
      }

      // İki olay arasında tarayıcıya denetimi geri vermiyoruz.
      const calls = await page.locator("#" + name + " form").evaluate(form => {
        const original = window.fetch;
        let count = 0;
        window.fetch = (...args) => {
          count++;
          return original(...args);
        };
        try {
          form.requestSubmit();
          form.requestSubmit();
          return count;
        } finally {
          window.fetch = original;
        }
      });
      assert.equal(calls, name === "react" ? 2 : 1);
    });
  }
});
