import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { measure, runConcurrent, runSequential } from "./B06.olcum.mjs";

const wait = (ms, value) => new Promise(resolve => {
  setTimeout(() => resolve(value), ms);
});

test("Sıralı başlatmada posta, pano bitmeden başlamaz", async () => {
  const events = [];
  const panel = Promise.withResolvers();
  const mail = Promise.withResolvers();

  const done = runSequential(
    () => { events.push("pano başladı"); return panel.promise; },
    () => { events.push("posta başladı"); return mail.promise; }
  );

  assert.deepEqual(events, ["pano başladı"]);
  panel.resolve("gösterildi");
  await Promise.resolve();
  assert.deepEqual(events, ["pano başladı", "posta başladı"]);

  mail.resolve("gönderildi");
  assert.deepEqual(await done, ["gösterildi", "gönderildi"]);
});

test("Pano sonuçlanmadan posta başlar ve sonuç sırası korunur", async () => {
  const events = [];
  const panel = Promise.withResolvers();
  const mail = Promise.withResolvers();

  const done = runConcurrent(
    () => { events.push("pano başladı"); return panel.promise; },
    () => { events.push("posta başladı"); return mail.promise; }
  );

  assert.deepEqual(events, ["pano başladı", "posta başladı"]);
  mail.resolve("gönderildi");
  panel.resolve("gösterildi");
  assert.deepEqual(await done, ["gösterildi", "gönderildi"]);
});

test("Pano hatasında sıralı başlatma postayı başlatmaz, birlikte başlatma hemen reddeder", async () => {
  const error = new Error("Pano kapalı");

  let mailStartedSeq = false;
  await assert.rejects(
    runSequential(() => Promise.reject(error), () => { mailStartedSeq = true; return Promise.resolve("ok"); }),
    reason => reason === error
  );
  assert.equal(mailStartedSeq, false);

  const pendingMail = Promise.withResolvers();
  let mailStartedAll = false;
  const both = runConcurrent(
    () => Promise.reject(error),
    () => { mailStartedAll = true; return pendingMail.promise; }
  );
  assert.equal(mailStartedAll, true);
  await assert.rejects(both, reason => reason === error);
  pendingMail.resolve("gecikmiş posta");
  await pendingMail.promise;
});

test("Sahte saat ile sıralı süre toplamı, birlikte süre en uzun görevi verir", async t => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  t.mock.method(performance, "now", () => Date.now());

  const seqPromise = measure(() => runSequential(
    () => wait(40, "pano"),
    () => wait(60, "posta")
  ));
  await Promise.resolve();
  t.mock.timers.tick(40);
  await Promise.resolve();
  t.mock.timers.tick(60);
  const seq = await seqPromise;
  assert.deepEqual(seq, { result: ["pano", "posta"], elapsedMs: 100 });

  const allPromise = measure(() => runConcurrent(
    () => wait(40, "pano"),
    () => wait(60, "posta")
  ));
  await Promise.resolve();
  t.mock.timers.tick(60);
  const all = await allPromise;
  assert.deepEqual(all, { result: ["pano", "posta"], elapsedMs: 60 });
});

test("CLI gerçek performance.now çıktısını sıralı ve birlikte olarak yazar", () => {
  const script = fileURLToPath(new URL("./B06.olcum.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  const lines = run.stdout.trim().split(/\r?\n/);
  assert.equal(lines.length, 2);
  assert.match(lines[0], /^sıralı: \d+\.\d{2} ms \| pano hazır, posta gönderildi$/);
  assert.match(lines[1], /^birlikte: \d+\.\d{2} ms \| pano hazır, posta gönderildi$/);
});
