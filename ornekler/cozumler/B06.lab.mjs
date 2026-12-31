import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "../B03.mjs";
import { notify } from "../B06.mjs";
import { waitForBoth } from "../B06.bekle.mjs";

test("1. İkinci talebin üç farklı zamanı", async () => {
  for (const [when, current, later] of [
    ["hemen", 1, 1],
    ["mikro görevlerden sonra", 3, 1],
    ["bildirimden sonra", 3, 3]
  ]) {
    const room = createRoom();
    const log = [];
    const done = notify(room, 1, log);
    if (when === "mikro görevlerden sonra") await Promise.resolve();
    if (when === "bildirimden sonra") await done;
    assert.equal(room.request(2), "Kabul");
    await done;
    assert.deepEqual(log, [
      ["karar", "Kabul"], ["kayıt", 3],
      ["güncel", current], ["zamanlayıcı", later]
    ], when);
    assert.equal(room.occupied, 23);
    assert.equal(room.available(), 1);
  }
});

test("1. Ret bildirimi sonraki kabulden önce tamamlanır", async () => {
  const room = createRoom();
  const log = [];
  await notify(room, 5, log);
  assert.deepEqual(log, [
    ["karar", "Yer yok"], ["kayıt", 4],
    ["güncel", 4], ["zamanlayıcı", 4]
  ]);
  assert.equal(room.request(2), "Kabul");
  assert.equal(room.occupied, 22);
  assert.equal(room.available(), 2);
});

test("2. Bekleyen sözün tepkisi ancak sonuç hazır olunca sıraya girer", async () => {
  for (const early of [false, true]) {
    const order = [];
    const { promise, resolve } = Promise.withResolvers();
    const done = promise.then(() => { order.push("söz"); });
    if (early) resolve();
    queueMicrotask(() => order.push("dış"));
    if (!early) resolve();
    order.push("bitir");
    await done;
    assert.deepEqual(order, early
      ? ["bitir", "söz", "dış"]
      : ["bitir", "dış", "söz"]);
  }
});

test("3. Talep işlenemezse notify söz döndürmeden hata verir", () => {
  const failure = new Error("Salon kapalı");
  const room = { request() { throw failure; } };
  const log = [];
  assert.throws(() => notify(room, 1, log), error => error === failure);
  assert.deepEqual(log, []);
});

function recordAnswer(state, log) {
  const saved = state.choice;
  return new Promise(resolve => {
    queueMicrotask(() => log.push(["ilk", saved]));
    queueMicrotask(() => log.push(["güncel", state.choice]));
    setTimeout(() => {
      log.push(["son", state.choice]);
      resolve();
    }, 0);
  });
}

test("Sınavda ikinci seçim hemen yapılır", async () => {
  const state = { choice: "A" };
  const log = [];
  const done = recordAnswer(state, log);
  state.choice = "B";
  await done;
  assert.deepEqual(log, [["ilk", "A"], ["güncel", "B"], ["son", "B"]]);
});

test("Sınavda ikinci seçim bekleme noktasından sonra yapılır", async () => {
  const state = { choice: "A" };
  const log = [];
  const done = recordAnswer(state, log);
  await Promise.resolve();
  assert.deepEqual(log, [["ilk", "A"], ["güncel", "A"]]);
  state.choice = "B";
  await done;
  assert.deepEqual(log, [["ilk", "A"], ["güncel", "A"], ["son", "B"]]);
});

function startUpload(gate, log, signal) {
  return gate.promise.then(() => {
    signal?.throwIfAborted();
    log.push("yüklendi");
  });
}

test("Süre dolsa da iptal edilmeyen yükleme günlüğe yazılır", async () => {
  const gate = Promise.withResolvers();
  const log = [];
  const task = startUpload(gate, log);
  await assert.rejects(waitForBoth(Promise.resolve("hazır"), task, 1), /Süre doldu/);
  assert.deepEqual(log, []);
  gate.resolve();
  await task;
  assert.deepEqual(log, ["yüklendi"]);
});

test("İptal edilen yükleme AbortError ile reddedilir ve günlük boş kalır", async () => {
  const gate = Promise.withResolvers();
  const controller = new AbortController();
  const log = [];
  const task = startUpload(gate, log, controller.signal);
  await assert.rejects(waitForBoth(Promise.resolve("hazır"), task, 1), /Süre doldu/);
  assert.deepEqual(log, []);
  controller.abort();
  gate.resolve();
  await assert.rejects(task, error => error.name === "AbortError");
  assert.deepEqual(log, []);
});
