import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "./B03.mjs";
import { notify } from "./B06.mjs";

test("İkinci talep mikro görevlerden önce işlenir", async () => {
  const room = createRoom();
  const log = [];
  const done = notify(room, 1, log);
  assert.deepEqual(log, [["karar", "Kabul"]]);
  assert.equal(room.request(2), "Kabul");
  await done;
  assert.deepEqual(log, [
    ["karar", "Kabul"], ["kayıt", 3],
    ["güncel", 1], ["zamanlayıcı", 1]
  ]);
});

test("Bekleme noktasını taşıyınca güncel okuma değişir", async () => {
  const room = createRoom();
  const log = [];
  const done = notify(room, 1, log);
  await Promise.resolve();
  assert.deepEqual(log, [
    ["karar", "Kabul"], ["kayıt", 3], ["güncel", 3]
  ]);
  assert.equal(room.request(2), "Kabul");
  await done;
  assert.deepEqual(log[3], ["zamanlayıcı", 1]);
});

test("Ret ve geçersiz istek boş yer sayısını korur", async () => {
  for (const [size, decision] of [[5, "Yer yok"], [0, "Geçersiz istek"]]) {
    const log = [];
    await notify(createRoom(), size, log);
    assert.deepEqual(log, [
      ["karar", decision], ["kayıt", 4],
      ["güncel", 4], ["zamanlayıcı", 4]
    ]);
  }
});

test("Tek await iç içe mikro görevlerin hepsini beklemez", async () => {
  const order = [];
  const finished = new Promise(resolve => {
    queueMicrotask(() => {
      order.push("dış");
      queueMicrotask(() => {
        order.push("iç");
        resolve();
      });
    });
  });
  await Promise.resolve();
  assert.deepEqual(order, ["dış"]);
  await finished;
  assert.deepEqual(order, ["dış", "iç"]);
});
