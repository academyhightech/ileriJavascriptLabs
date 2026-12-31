import { test } from "node:test";
import assert from "node:assert/strict";
import { waitForBoth } from "./B06.bekle.mjs";

test("Posta önce bitse de sonuçta önce pano gelir", async () => {
  const panel = Promise.withResolvers();
  const mail = Promise.withResolvers();
  const result = waitForBoth(panel.promise, mail.promise, 1000);
  mail.resolve("gönderildi");
  panel.resolve("gösterildi");
  assert.deepEqual(await result, ["gösterildi", "gönderildi"]);
});

test("Posta beklerken pano hatası aynen iletilir", async () => {
  const mail = Promise.withResolvers();
  const error = new Error("Ekran kapalı");
  const result = waitForBoth(Promise.reject(error), mail.promise, 1000);
  await assert.rejects(result, reason => reason === error);
});

test("Süre dolunca bekleme biter, posta yine ulaşır", async () => {
  const mail = Promise.withResolvers();
  const log = [];
  const delivery = mail.promise.then(() => log.push("posta"));
  const result = waitForBoth(Promise.resolve("pano"), delivery, 1);
  await assert.rejects(result, /Süre doldu/);
  assert.deepEqual(log, []);
  mail.resolve();
  await delivery;
  assert.deepEqual(log, ["posta"]);
});

test("Başarıda ve hatada zamanlayıcı temizlenir", async t => {
  const start = t.mock.method(globalThis, "setTimeout");
  const clear = t.mock.method(globalThis, "clearTimeout");
  await waitForBoth(Promise.resolve(1), Promise.resolve(2), 750);
  assert.equal(clear.mock.callCount(), 1);
  assert.equal(start.mock.calls[0].arguments[1], 750);
  assert.equal(clear.mock.calls[0].arguments[0], start.mock.calls[0].result);
  await assert.rejects(waitForBoth(Promise.reject(new Error("x")),
    Promise.resolve(2), 1000), /x/);
  assert.equal(clear.mock.callCount(), 2);
  assert.equal(start.mock.calls[1].arguments[1], 1000);
  assert.equal(clear.mock.calls[1].arguments[0], start.mock.calls[1].result);
});
