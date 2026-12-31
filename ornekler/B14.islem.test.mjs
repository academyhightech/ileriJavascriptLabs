import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { service, store } from "./B14.mjs";
import { ledger, safeService } from "./B14.islem.mjs";

async function start(t, create, file, hooks) {
  const server = create(file, hooks);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.listening && server[Symbol.asyncDispose]());
  const base = "http://127.0.0.1:" + server.address().port;
  return {
    used: async () => (await (await fetch(base + "/rooms")).json())[1].used,
    async sell(sale, count = 4, { room = "B", signal } = {}) {
      const headers = { "Content-Type": "application/json" };
      if (sale) headers["Idempotency-Key"] = sale;
      const res = await fetch(base + "/reservations", {
        method: "POST", signal, headers, body: JSON.stringify({ room, count })
      });
      return { status: res.status, trace: res.headers.get("x-request-id"),
        retry: res.headers.get("retry-after"), body: await res.json() };
    }
  };
}

for (const [create, status, used] of [[service, 201, 20], [safeService, 200, 16]]) {
  test(create.name + ": kayıp yanıttan sonra tekrar, doluluk " + used, async t => {
    const client = new AbortController();
    const api = await start(t, create, ":memory:", { afterWrite: () => client.abort() });
    const sale = randomUUID();
    await assert.rejects(api.sell(sale, 4, { signal: client.signal }), { name: "AbortError" });
    assert.equal(await api.used(), 16);
    assert.equal((await api.sell(sale)).status, status);
    assert.equal(await api.used(), used);
  });
}

test("Satış kimliği korunur, istek kimliği her denemede değişir", async t => {
  const api = await start(t, safeService);
  const sale = randomUUID();
  const first = await api.sell(sale);
  const again = await api.sell(sale);
  assert.deepEqual([first.status, again.status], [201, 200]);
  assert.deepEqual(first.body, { sale, room: "B", count: 4, used: 16 });
  assert.deepEqual(again.body, first.body);
  assert.notEqual(again.trace, first.trace);
});

test("Farklı gövde ve geçersiz kimlik satış yapmaz", async t => {
  const api = await start(t, safeService);
  const sale = randomUUID();
  await api.sell(sale);
  assert.equal((await api.sell(sale, 5)).status, 422);
  assert.equal((await api.sell(sale, 4, { room: "A" })).status, 422);
  for (const bad of [undefined, "1", sale + "0"]) {
    assert.equal((await api.sell(bad)).status, 400);
  }
  assert.equal(await api.used(), 16);
});

test("Reddedilen talep kimliği tüketmez", async t => {
  const api = await start(t, safeService);
  const sale = randomUUID();
  assert.equal((await api.sell(sale, 21)).status, 409);
  assert.equal((await api.sell(sale, 4)).status, 201);
  assert.equal(await api.used(), 16);
});

test("Satış kaydı yazılamazsa doluluk da geri alınır", t => {
  const desk = ledger(":memory:");
  t.after(desk.close);
  desk.db.exec(`CREATE TRIGGER stop BEFORE INSERT ON sales
    BEGIN SELECT RAISE(ABORT, 'kayıt yazılamadı'); END`);
  const sale = randomUUID();
  assert.throws(() => desk.sell(sale, "B", 4), /kayıt yazılamadı/);
  assert.equal(desk.list()[1].used, 12);
  assert.equal(desk.db.isTransaction, false);
  desk.db.exec("DROP TRIGGER stop");
  assert.equal(desk.sell(sale, "B", 4)[0], 201);
  assert.equal(desk.list()[1].used, 16);
});

for (const begin of ["BEGIN IMMEDIATE", "BEGIN"]) {
  test(begin + " kilidi 503 verir, aynı kimlikle tek satış kalır", async t => {
    const dir = await mkdtemp(join(tmpdir(), "B14-islem-"));
    const file = join(dir, "salon.sqlite");
    const onError = t.mock.fn();
    const server = safeService(file, { onError });
    const api = await start(t, () => server);
    const other = store(file);
    try {
      const sale = randomUUID();
      other.db.exec(begin);
      other.list();
      const busy = await api.sell(sale);
      assert.deepEqual([busy.status, busy.retry], [503, "1"]);
      other.db.exec("ROLLBACK");
      assert.equal(await api.used(), 12);
      assert.deepEqual([(await api.sell(sale)).status, (await api.sell(sale)).status], [201, 200]);
      assert.equal(await api.used(), 16);
      assert.equal(onError.mock.callCount(), 0);
    } finally {
      other.close();
      await server[Symbol.asyncDispose]();
      await rm(dir, { recursive: true, force: true });
    }
  });
}

test("Büyük harfli UUID kabul edilir, küçük harfle eşitlenip tek satış kalır", async t => {
  const api = await start(t, safeService);
  const lower = randomUUID();
  const upper = lower.toUpperCase();
  const first = await api.sell(upper);
  assert.equal(first.status, 201);
  assert.equal(first.body.sale, lower);
  const again = await api.sell(lower);
  assert.equal(again.status, 200);
  assert.deepEqual(again.body, first.body);
  assert.equal(await api.used(), 16);
  for (const bad of ["", "123", lower.replace(/[0-9a-f]/, "g"), lower.slice(0, -1)]) {
    assert.equal((await api.sell(bad)).status, 400);
  }
});
