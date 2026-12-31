import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { adapt, observe, command, createPanel } from "./B08.desen.mjs";

test("Uyarlayıcı kimliği iletir ve sıfırı korur", () => {
  const scan = adapt(id => {
    assert.equal(id, "B");
    return { total: 7, hits: 0 };
  }, "B");
  assert.deepEqual(scan(7), { count: 0 });
  assert.throws(() => scan(6), RangeError);
});

test("Arşiv sınırında bozuk değerler reddedilir", () => {
  for (const hits of [-1, 8, 1.5, "3", NaN])
    assert.throws(() => adapt(() => ({ total: 7, hits }), "A")(7), RangeError);
});

test("Süsleyici aynı sonucu döndürür, başarısız taramayı duyurmaz", async () => {
  const row = { count: 3 };
  const log = [];
  const scan = observe(async n => {
    if (n !== 7) throw new RangeError();
    return row;
  }, x => log.push(x));
  assert.equal(await scan(7), row);
  await assert.rejects(scan(6), RangeError);
  assert.deepEqual(log, [3]);
});

test("Komut kimliği saklar, aboneleri çalıştığı anda bulur", async () => {
  const panel = createPanel();
  const first = command("A", 7, panel);
  const second = command("B", 7, panel);
  const log = [];
  const stop = panel.subscribe(x => log.push("E" + x));
  panel.subscribe(x => log.push("G" + x));
  assert.deepEqual(log, []);
  assert.deepEqual(await first(), { scanned: 7, suitable: 3 });
  stop();
  assert.deepEqual(await second(), { scanned: 7, suitable: 0 });
  await assert.rejects(command("C", 7, panel)(), /Tarama bulunamadı/);
  assert.deepEqual(log, ["E3", "G3", "G0"]);
});

test("Panolar bağımsızdır, ayrılma sonraki yayında etkili olur", () => {
  const panel = createPanel();
  const log = [];
  panel.subscribe(() => stop());
  const stop = panel.subscribe(x => log.push(x));
  createPanel().publish(9);
  panel.publish(3);
  panel.publish(0);
  assert.deepEqual(log, [3]);
});

test("Eşzamanlı dinleyici hatası komutu reddeder ve yayını keser", async () => {
  const panel = createPanel();
  const failure = new Error("Ekran");
  const log = [];
  panel.subscribe(() => { throw failure; });
  panel.subscribe(x => log.push(x));
  await assert.rejects(command("A", 7, panel)(), error => error === failure);
  assert.deepEqual(log, []);
});

test("Döngüde ilk okunan bağ giriş dosyasına göre değişir", () => {
  for (const [entry, name] of [["a", "hits"], ["b", "caption"]]) {
    const path = fileURLToPath(new URL("./B08." + entry + ".mjs", import.meta.url));
    const run = spawnSync(process.execPath, [path], { encoding: "utf8" });
    assert.equal(run.status, 1);
    assert.match(run.stderr, new RegExp("ReferenceError:.*" + name));
  }
});
