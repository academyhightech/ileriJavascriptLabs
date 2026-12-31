import { connect } from "node:net";
import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { traced, ScanError, shutdown } from "./B09.iz.mjs";

async function start(t, scan, onError) {
  const server = traced(scan, onError);
  t.after(() => server.listening ? shutdown(server) : undefined);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  return { server, get: n => fetch(base + "/report?n=" + n, {
    headers: { "X-Request-Id": "client", Connection: "close" }
  }) };
}

test("İç neden yalnız kayıtta kalır ve yanıtla aynı kimliği taşır", async t => {
  const failure = new Error("/private/archive.json");
  const log = [];
  const { get } = await start(t, async () => { throw failure; }, e => log.push(e));
  const res = await get(7);
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: "SCAN_FAILED" });
  assert.equal(log.length, 1);
  assert.ok(log[0] instanceof ScanError);
  assert.equal(log[0].cause, failure);
  assert.equal(log[0].id, res.headers.get("x-request-id"));
  assert.notEqual(log[0].id, "client");
  assert.doesNotMatch(JSON.stringify([...res.headers]), /private/);
});

test("Erken dönüş de kimlik alır, hatalı sorgu iç hata üretmez", async t => {
  const log = [];
  const { get } = await start(t, undefined, e => log.push(e));
  const ids = new Set();
  for (const [n, status] of [["07", 400], [7, 200]]) {
    const res = await get(n);
    assert.equal(res.status, status);
    const id = res.headers.get("x-request-id");
    assert.ok(id && id !== "client");
    ids.add(id);
    await res.text();
  }
  assert.equal(ids.size, 2);
  assert.deepEqual(log, []);
});

test("Kayıt hatası ilk yanıtı ve sonraki isteği bozmaz", async t => {
  let calls = 0;
  const { get } = await start(t, n => {
    if (n === 7) throw new Error("Arşiv");
    return { count: 0 };
  }, async () => { calls++; throw new Error("Günlük"); });
  const bad = await get(7);
  assert.equal(bad.status, 500);
  await bad.text();
  assert.equal(calls, 1);
  const good = await get(5);
  assert.equal(good.status, 200);
  assert.deepEqual(await good.json(), { scanned: 5, suitable: 0 });
});

test("Kapanış yeni bağlantıyı reddeder, etkin isteği tamamlar", { timeout: 5000 }, async t => {
  const ready = Promise.withResolvers();
  const gate = Promise.withResolvers();
  const { get, server } = await start(t, () => {
    ready.resolve();
    return gate.promise;
  });
  const pending = get(7);
  await ready.promise;
  const closing = shutdown(server);
  try {
    assert.equal(server.listening, false);
    await assert.rejects(get(5), e => e.cause?.code === "ECONNREFUSED");
  } finally {
    gate.resolve({ count: 3 });
  }
  const res = await pending;
  assert.deepEqual(await res.json(), { scanned: 7, suitable: 3 });
  await closing;
});


test("JSON üretim hatası tarama kaydına girmez", async t => {
  const log = [];
  const { get } = await start(t, () => ({ count: 3n }), e => log.push(e));
  const res = await get(7);
  assert.equal(res.status, 500);
  assert.ok(res.headers.get("x-request-id"));
  assert.deepEqual(await res.json(), { error: "SCAN_FAILED" });
  assert.deepEqual(log, []);
});

test("Sessiz bağlantı bekleme süresinden sonra kapatılır", { timeout: 3000 }, async t => {
  const { server } = await start(t);
  const accepted = once(server, "connection");
  const client = connect(server.address().port, "127.0.0.1");
  t.after(() => client.destroy());
  const closed = once(client, "close");
  await accepted;
  await Promise.all([shutdown(server, 50), closed]);
  assert.equal(client.destroyed, true);
});
