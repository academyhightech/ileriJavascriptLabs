import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createDesk } from "./B02.mjs";
import { createDisplay } from "./B02.onbellek.mjs";

test("B02.sayac.mjs canlı bağ, anlık değer ve sözcüksel kapsamı ayırır", () => {
  const script = fileURLToPath(new URL("./B02.sayac.mjs", import.meta.url));
  const run = spawnSync(process.execPath, [script], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(run.stdout.trim().split(/\r?\n/), ["20 21 20", "99 21"]);
});

test("Gişe kapanımı çağıranın yerel room bağını değil kendi bağını okur", () => {
  const a = createDesk();
  const snapshotFree = a.available();
  const readFree = a.available;
  const send = a.request;

  function withShadowRoom(fn) {
    const room = { capacity: 100, occupied: 0 };
    return [fn(), room.occupied];
  }

  assert.deepEqual(withShadowRoom(() => readFree()), [4, 0]);
  assert.deepEqual(withShadowRoom(() => send(2)), ["Kabul", 0]);
  assert.equal(snapshotFree, 4);
  assert.equal(readFree(), 2);
  assert.equal(a.occupied(), 22);
});

test("Döngüde ortak bağ son gişeye, blok bağı her gişeye ayrı bağlanır", () => {
  const sharedDesks = [];
  const sharedActions = [];
  let current;
  for (let i = 0; i < 3; i++) {
    current = createDesk();
    sharedDesks.push(current);
    sharedActions.push(() => current.request(1));
  }
  for (const act of sharedActions) assert.equal(act(), "Kabul");
  assert.deepEqual(sharedDesks.map(d => d.occupied()), [20, 20, 23]);

  const ownDesks = [];
  const ownActions = [];
  for (let i = 0; i < 3; i++) {
    const desk = createDesk();
    ownDesks.push(desk);
    ownActions.push(() => desk.request(1));
  }
  for (const act of ownActions) assert.equal(act(), "Kabul");
  assert.deepEqual(ownDesks.map(d => d.occupied()), [21, 21, 21]);
});

test("Arayüz nesnesi saklanmasa da ayrılan işlevler aynı bağı paylaşır", () => {
  function openChannels() {
    return createDesk();
  }
  const { occupied, available, request } = openChannels();
  assert.equal(occupied(), 20);
  assert.equal(available(), 4);
  assert.equal(request(3), "Kabul");
  assert.equal(occupied(), 23);
  assert.equal(available(), 1);
});

test("Ayrı çağrıların işlevlerini birleştirmek bağları birleştirmez, kopya anahtar silmez", () => {
  const a = createDesk();
  const b = createDesk();
  const mixed = { available: a.available, request: b.request };
  assert.equal(mixed.request(3), "Kabul");
  assert.deepEqual([mixed.available(), a.available(), b.available()], [4, 4, 1]);

  const display = createDisplay(free => free + " boş");
  assert.equal(display.show(a), "4 boş");
  assert.equal(display.remove({ ...a }), false);
  assert.equal(display.count(), 1);
  assert.equal(display.remove(a), true);
  assert.equal(display.count(), 0);
});

test("Tablo temizlense de ayrı saklanan okuyucu salonu görür", () => {
  let a = createDesk();
  const readA = a.available;
  const display = createDisplay(free => free + " boş");
  display.show(a);
  a = null;
  assert.deepEqual([display.count(), readA()], [1, 4]);
  display.clear();
  assert.deepEqual([display.count(), readA()], [0, 4]);
});
