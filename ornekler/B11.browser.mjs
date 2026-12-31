import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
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
  const xss = '<b>7</b><img src=x onerror="window.__xss=1">&n=5';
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
      let seenParams = null;
      const reqListener = req => {
        if (req.url().includes("/report?")) {
          seenParams = new URL(req.url()).searchParams.getAll("n");
        }
      };
      page.on("request", reqListener);
      try {
        await check(xss, "1 ile 100 000 arasında bir tam sayı girin.");
      } finally {
        page.off("request", reqListener);
      }
      assert.deepEqual(seenParams, [xss]);
      assert.equal(await input.inputValue(), xss);
      assert.equal(await panel.locator("b, img, script").count(), 0);
      assert.equal(await page.evaluate(() => window.__xss), undefined);
    });
  }
  assert.deepEqual(errors, []);
});

test("Üç arayüz işaretleme içeren girdiyi metin olarak gösterir, HTML oluşturmaz", async t => {
  const payload = '<b>7</b><img src=x onerror="window.__xss=1">';
  const dir = fileURLToPath(new URL("./", import.meta.url));
  const result = await build({
    absWorkingDir: dir,
    tsconfig: fileURLToPath(new URL("./tsconfig.json", import.meta.url)),
    jsx: "automatic",
    stdin: {
      contents: `
        import { useState } from "react";
        import { createRoot } from "react-dom/client";
        import { createApp, ref } from "vue";
        import "@angular/compiler";
        import { Component, signal } from "@angular/core";
        import { bootstrapApplication } from "@angular/platform-browser";

        const initial = ${JSON.stringify(payload)};

        function ReactBox() {
          const [text, setText] = useState(initial);
          return <><input aria-label="react-in" value={text} onChange={e => setText(e.target.value)} /><output>{text}</output></>;
        }
        createRoot(document.getElementById("react")).render(<ReactBox />);

        createApp({
          setup() { return { text: ref(initial) }; },
          template: '<input aria-label="vue-in" v-model="text"><output>{{ text }}</output>'
        }).mount("#vue");

        @Component({
          selector: "xss-box",
          template: '<input aria-label="angular-in" [value]="text()" (input)="text.set($any($event.target).value)"><output>{{ text() }}</output>'
        })
        class AngularBox {
          text = signal(initial);
        }
        bootstrapApplication(AngularBox);
      `,
      resolveDir: dir,
      loader: "tsx"
    },
    alias: { vue: "vue/dist/vue.esm-bundler.js" },
    define: {
      "process.env.NODE_ENV": '"production"',
      __VUE_OPTIONS_API__: "true",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false"
    },
    bundle: true,
    format: "esm",
    outdir: "dist",
    write: false
  });
  const bundle = result.outputFiles.find(f => basename(f.path) === "stdin.js").contents;
  const html = `<!doctype html><meta charset="utf-8">
    <div id="react"></div><div id="vue"></div><xss-box id="angular"></xss-box>
    <script type="module" src="/app.js"></script>`;
  const server = createServer((req, res) => {
    res.setHeader("Content-Type", (req.url === "/" ? "text/html" : "text/javascript") + "; charset=utf-8");
    res.end(req.url === "/" ? html : bundle);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", error => { errors.push(error.message); console.error(error.message); });
  await page.goto("http://127.0.0.1:" + server.address().port);

  const nextPayload = '<script>window.__xss=2</script><i>5</i>';
  for (const name of ["react", "vue", "angular"]) {
    const box = page.locator("#" + name);
    const out = box.locator("output");
    await out.waitFor();
    assert.equal(await out.textContent(), payload);
    assert.equal(await box.locator("b, img, script, i").count(), 0);
    await box.locator("input").fill(nextPayload);
    assert.equal(await out.textContent(), nextPayload);
    assert.equal(await box.locator("b, img, script, i").count(), 0);
  }
  assert.equal(await page.evaluate(() => window.__xss), undefined);
  assert.deepEqual(errors, []);
});
