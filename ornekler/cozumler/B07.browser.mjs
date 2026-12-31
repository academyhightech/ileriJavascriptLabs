import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { demo } from "./B07.server.mjs";

async function open(t, exam) {
  const server = demo(exam);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server[Symbol.asyncDispose]());
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  t.diagnostic(browser.version());
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.goto("http://127.0.0.1:" + server.address().port);
  return page;
}

async function scan(page, n, method, expected) {
  await page.selectOption("#size", String(n));
  const rows = page.locator("tbody tr");
  const previous = await rows.count();
  await page.click("#" + method);
  await rows.nth(previous).waitFor();
  const cells = await rows.nth(previous).locator("td").allTextContents();
  assert.equal(cells[0], method === "main" ? "Ana iş parçacığı" : "Web Worker");
  assert.equal(cells[1], n.toLocaleString("tr-TR"));
  assert.equal(cells[2], expected.toLocaleString("tr-TR"));
  for (const value of cells.slice(3, 6)) assert.match(value, /^[\d.]+(,\d+)?$/);
  assert.equal(cells[6], "—");
  return cells;
}

test("Salon taraması iki ortamda aynı sonucu verir", async t => {
  const page = await open(t, false);
  for (const [n, expected] of [[10, 4], [100_000_000, 40_000_000], [200_000_000, 80_000_000]]) {
    for (const method of ["main", "worker"]) {
      t.diagnostic((await scan(page, n, method, expected)).join(" | "));
    }
  }
  await page.click("#probe");
  assert.match(await page.innerText("#delay"), /ms$/);
  assert.equal(await page.locator("tbody tr:last-child td:last-child").innerText(), "—");
});

test("Yalnızca tarama aralığına düşen tıklama satıra yazılır", async t => {
  const page = await open(t, false);
  await page.selectOption("#size", "200000000");
  for (const method of ["main", "worker"]) {
    let delay = "—";
    for (let attempt = 0; attempt < 3 && delay === "—"; attempt++) {
      const start = await page.locator("#" + method).boundingBox();
      const probe = await page.locator("#probe").boundingBox();
      const rows = page.locator("tbody tr");
      const index = await rows.count();
      await page.mouse.click(start.x + 8, start.y + 8);
      await new Promise(resolve => setTimeout(resolve, 45));
      await page.mouse.click(probe.x + 8, probe.y + 8);
      const cell = rows.nth(index).locator("td").last();
      await cell.waitFor();
      delay = await cell.innerText();
    }
    assert.match(delay, /^[\d.]+(,\d+)?$/, "Tarama sırasında tıklama yakalanamadı");
    t.diagnostic(method + " " + delay + " ms");
  }
});

test("Sınavda işçi yükleme hatasından sonra yeniden denenebilir", async t => {
  const page = await open(t, true);
  await page.route("**/B07.worker.mjs", route => route.fulfill({ status: 404 }), { times: 1 });
  await page.click("#worker");
  await page.getByText("İşçi çalışmadı", { exact: true }).waitFor();
  assert.equal(await page.locator("tbody tr").count(), 0);
  for (const id of ["main", "worker", "size"]) assert.ok(await page.isEnabled("#" + id));
  for (const [n, expected] of [[60, 0], [61, 1], [101, 41], [202, 82]]) {
    for (const method of ["worker", "main"]) await scan(page, n, method, expected);
  }
});
