import test from "node:test";
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { openDesk } from "./B14.islem.mjs";

async function start(file, children) {
  const child = fork(new URL("./EkB.gise.mjs", import.meta.url), [file], { execArgv: [] });
  const exit = once(child, "exit");
  children.set(child, exit);
  const message = async () => {
    const [value] = await Promise.race([
      once(child, "message", { signal: AbortSignal.timeout(8000) }),
      exit.then(([code]) => { throw new Error("Gişe erken kapandı: " + code); })
    ]);
    return value;
  };
  const port = await message();
  assert.ok(Number.isInteger(port));
  const base = "http://127.0.0.1:" + port;
  return {
    async rooms() {
      const res = await fetch(base + "/rooms", { signal: AbortSignal.timeout(5000) });
      assert.equal(res.status, 200);
      return res.json();
    },
    async reserve(room, count) {
      const res = await fetch(base + "/reservations", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room, count }), signal: AbortSignal.timeout(12000)
      });
      return { status: res.status, body: await res.json() };
    },
    async pauseWrites() {
      const ack = message();
      child.send("wait");
      assert.equal(await ack, "waiting");
    },
    message,
    release: () => child.send("write"),
    async stop() {
      child.send("stop");
      const [code] = await exit;
      assert.equal(code, 0);
      children.delete(child);
    }
  };
}

test("İki bağımsız gişe ve yeniden açılan salon", { timeout: 30000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), "ek-b-"));
  const file = join(dir, "salon.sqlite");
  const children = new Map();
  t.after(async () => {
    for (const child of children.keys()) child.kill();
    await Promise.allSettled(children.values());
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  const first = await start(file, children);
  const second = await start(file, children);
  const initial = [{ id: "A", capacity: 24, used: 20 }, { id: "B", capacity: 32, used: 12 }];
  const full = [{ ...initial[0], used: 24 }, initial[1]];
  assert.deepEqual(await first.rooms(), initial);
  assert.deepEqual(await second.rooms(), initial);
  assert.equal((await first.reserve("A", 0)).status, 400);
  assert.deepEqual(await second.rooms(), initial);
  t.diagnostic("Geçersiz talep 400 · A 20/24 · B 12/32");

  await Promise.all([first.pauseWrites(), second.pauseWrites()]);
  const ready = Promise.all([first.message(), second.message()]).then(messages => {
    assert.deepEqual(messages, ["ready", "ready"]);
    first.release();
    second.release();
  });
  const [, left, right] = await Promise.all([ready, first.reserve("A", 4), second.reserve("A", 4)]);
  const results = [left, right].sort((a, b) => a.status - b.status);
  assert.deepEqual(results.map(r => r.status), [201, 409]);
  assert.deepEqual(results[0].body, full[0]);
  assert.deepEqual(await first.rooms(), full);
  assert.deepEqual(await second.rooms(), full);
  t.diagnostic("İki gişe yazmaya hazır · kararlar 201 ve 409 · A 24/24 · B 12/32");
  await Promise.all([first.stop(), second.stop()]);

  const third = await start(file, children);
  assert.deepEqual(await third.rooms(), full);
  assert.equal((await third.reserve("A", 1)).status, 409);
  assert.deepEqual(await third.rooms(), full);
  assert.equal((await third.reserve("B", 4)).status, 201);
  assert.deepEqual(await third.rooms(), [full[0], { ...initial[1], used: 16 }]);
  t.diagnostic("Yeni süreç · A için 409 · B için 201 · A 24/24 · B 16/32");
  await third.stop();
});

async function lab(t) {
  const dir = await mkdtemp(join(tmpdir(), "ek-b-islem-"));
  const file = join(dir, "salon.sqlite");
  const desks = [];
  t.after(async () => {
    await Promise.all(desks.map(desk => desk.kill()));
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  });
  return { file, async open(onStage) {
    const desk = await openDesk(file, onStage);
    desks.push(desk);
    return desk;
  } };
}

const filled = async desk => (await desk.rooms())[1].used;

test("Seçmeli: iki süreç aynı satışı bir kez kaydeder", { timeout: 30000 }, async t => {
  const { open } = await lab(t);
  const both = Promise.withResolvers();
  let ready = 0;
  const onStage = stage => {
    if (stage !== "before") return;
    if (++ready === 2) both.resolve();
    return both.promise;
  };
  const first = await open(onStage);
  const second = await open(onStage);
  assert.equal(await filled(first), 12);
  const sale = randomUUID();
  const replies = await Promise.all([first.sell(sale, "B", 4), second.sell(sale, "B", 4)]);
  assert.deepEqual(replies.map(r => r.status).sort(), [200, 201]);
  assert.deepEqual(replies[0].body, replies[1].body);
  assert.deepEqual([await filled(first), await filled(second)], [16, 16]);
  assert.deepEqual([await first.stop(), await second.stop()], [0, 0]);

  const third = await open();
  assert.equal((await third.sell(sale, "B", 4)).status, 200);
  assert.equal((await third.sell(sale, "B", 5)).status, 422);
  assert.equal(await filled(third), 16);
  t.diagnostic("İki süreç 201 ve 200 · yeni süreç 200 · farklı gövde 422 · B 16/32");
});

test("Seçmeli: yazmadan sonra ölen süreç satışı kaybetmez", { timeout: 30000 }, async t => {
  const { open } = await lab(t);
  const written = Promise.withResolvers();
  const first = await open(stage => {
    if (stage !== "written") return;
    written.resolve();
    return new Promise(() => {});
  });
  const sale = randomUUID();
  const lost = assert.rejects(first.sell(sale, "B", 4));
  await written.promise;
  await first.kill();
  await lost;
  const second = await open();
  assert.equal(await filled(second), 16);
  assert.equal((await second.sell(sale, "B", 4)).status, 200);
  assert.equal(await filled(second), 16);
  t.diagnostic("Yanıttan önce süreç durdu · tekrar 200 · B 16/32");
});

test("Seçmeli: kilit 503 verir ve diğer isteği geciktirir", { timeout: 30000 }, async t => {
  const { file, open } = await lab(t);
  let delay;
  const desk = await open(stage => {
    if (stage !== "writing" || delay) return;
    const start = performance.now();
    delay = desk.rooms().then(() => Math.round(performance.now() - start));
  });
  const other = new DatabaseSync(file);
  const sale = randomUUID();
  try {
    other.exec("BEGIN IMMEDIATE");
    const busy = await desk.sell(sale, "B", 4);
    assert.deepEqual([busy.status, busy.retry], [503, "1"]);
    t.diagnostic("Kilit 503 · GET /rooms " + await delay + " ms");
    other.exec("ROLLBACK");
  } finally {
    other.close();
  }
  assert.equal(await filled(desk), 12);
  assert.equal((await desk.sell(sale, "B", 4)).status, 201);
  assert.equal((await desk.sell(sale, "B", 4)).status, 200);
  assert.equal(await filled(desk), 16);
});
