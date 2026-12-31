import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { request } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { closeOnSignal, experiment, roomQueue, service, store } from "./B14.mjs";

test("Kurulum hatası bağlantıyı kapatır ve asıl hatayı iletir", t => {
  const failure = new Error("Tablo kurulamadı");
  let connection;
  t.mock.method(DatabaseSync.prototype, "exec", function () {
    connection = this;
    throw failure;
  });
  assert.throws(() => store(":memory:"), error => error === failure);
  assert.equal(connection.isOpen, false);
});

async function start(t, file, hooks) {
  const server = service(file, hooks);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const stop = () => server.listening ? server[Symbol.asyncDispose]() : undefined;
  t.after(stop);
  return {
    base,
    server,
    stop,
    list: async () => (await (await fetch(base + "/rooms")).json()),
    post: (body = '{"room":"A","count":4}', type = "application/json") =>
      fetch(base + "/reservations", {
        method: "POST", headers: { "Content-Type": type }, body, duplex: "half"
      })
  };
}

test("Aynı doluluk iki farklı karar dizisini gizler", async () => {
  assert.deepEqual(await experiment(false), { reads: [20, 20], codes: [201, 201], used: 24 });
  assert.deepEqual(await experiment(true), { reads: [20, 24], codes: [201, 409], used: 24 });
});

test("A beklerken B ilerler, başarısız A kuyruğu bozmaz", { timeout: 3000 }, async () => {
  const queue = roomQueue();
  const gate = Promise.withResolvers();
  const calls = [];
  const first = queue("A", () => gate.promise);
  const second = queue("A", () => calls.push("A"));
  await queue("B", () => calls.push("B"));
  assert.deepEqual(calls, ["B"]);
  gate.reject(new Error("dur"));
  await assert.rejects(first, /dur/);
  await second;
  assert.deepEqual(calls, ["B", "A"]);
});

test("İlk işin temizliği, ikinci işin sırasını silmez", { timeout: 3000 }, async () => {
  const queue = roomQueue();
  const gate = Promise.withResolvers();
  const started = Promise.withResolvers();
  const order = [];
  const first = queue("A", () => order.push("1"));
  const second = queue("A", async () => {
    order.push("2 başladı");
    started.resolve();
    await gate.promise;
    order.push("2 bitti");
  });
  await first;
  await started.promise;
  const third = queue("A", () => order.push("3"));
  gate.resolve();
  await Promise.all([second, third]);
  assert.deepEqual(order, ["1", "2 başladı", "2 bitti", "3"]);
});

test("İki HTTP talebi, bir satış ve yeniden açılan veritabanı", async t => {
  const dir = await mkdtemp(join(tmpdir(), "B14-"));
  const file = join(dir, "rooms.sqlite");
  let api;
  try {
    api = await start(t, file);
    const replies = await Promise.all([api.post(), api.post()]);
    assert.deepEqual(replies.map(r => r.status).sort(), [201, 409]);
    assert.equal((await replies.find(r => r.ok).json()).used, 24);
    assert.equal((await api.list())[0].used, 24);
    await api.stop();
    api = await start(t, file);
    assert.equal((await api.list())[0].used, 24);
    assert.equal((await api.post()).status, 409);
    await api.stop();
  } finally {
    await api?.stop();
    await rm(dir, { recursive: true, force: true });
  }
});

test("İki ayrı bağlantı eski okumaya güvenmez", async t => {
  const dir = await mkdtemp(join(tmpdir(), "B14-"));
  const file = join(dir, "rooms.sqlite");
  const a = store(file), b = store(file);
  try {
    assert.deepEqual([a, b].map(db => db.list()[0].used), [20, 20]);
    assert.equal(a.reserve("A", 4).used, 24);
    assert.equal(b.reserve("A", 4), undefined);
    assert.equal(b.list()[0].used, 24);
  } finally {
    a.close();
    b.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test("Geçersiz gövdeler doluluğu değiştirmez", async t => {
  const api = await start(t);
  const foreign = await fetch(api.base + "/reservations", {
    method: "POST",
    headers: { Origin: "https://example.org", "Content-Type": "application/json" },
    body: '{"room":"A","count":4}'
  });
  assert.equal(foreign.status, 403);
  for (const body of ["{", "null", "[]", '{"room":"Z","count":1}', Buffer.from([255]),
    ...[0, -1, 1.2, "4", 33, null].map(count => JSON.stringify({ room: "A", count }))]) {
    assert.equal((await api.post(body)).status, 400);
  }
  assert.equal((await api.post("{}", "text/plain")).status, 415);
  async function* pieces() { yield "ş".repeat(512); yield "x"; }
  assert.equal((await api.post(pieces())).status, 413);
  assert.equal((await api.list())[0].used, 20);
  assert.equal((await api.post('{"room":"A","count":1}'.padEnd(1024))).status, 201);
});

test("500 yanıtı tek günlük kaydıyla eşleşir, sonraki talep çalışır", async t => {
  const cause = new Error("özel ayrıntı");
  let fail = true;
  const beforeWrite = () => {
    if (fail) { fail = false; throw cause; }
  };
  const onError = t.mock.fn();
  const api = await start(t, undefined, { beforeWrite, onError });
  const reply = await api.post();
  assert.equal(reply.status, 500);
  assert.deepEqual(await reply.json(), {});
  assert.equal(onError.mock.callCount(), 1);
  const [error] = onError.mock.calls[0].arguments;
  assert.equal(error.id, reply.headers.get("x-request-id"));
  assert.equal(error.cause, cause);
  const next = await api.post();
  assert.equal(next.status, 201);
  assert.notEqual(next.headers.get("x-request-id"), error.id);
  assert.equal(onError.mock.callCount(), 1);
});

test("GET /reservations için 405 ve Allow: POST", async t => {
  const api = await start(t);
  const reply = await fetch(api.base + "/reservations");
  assert.equal(reply.status, 405);
  assert.equal(reply.headers.get("allow"), "POST");
  assert.equal((await api.list())[0].used, 20);
});

for (const [name, begin] of [["yazıcı", "BEGIN IMMEDIATE"], ["okuyucu", "BEGIN"]]) {
  test("Kilit (" + name + ") 503 verir, kilit kalkınca tek satış olur", async t => {
    const dir = await mkdtemp(join(tmpdir(), "B14-"));
    const file = join(dir, "rooms.sqlite");
    const onError = t.mock.fn();
    const api = await start(t, file, { onError });
    const other = store(file);
    try {
      other.db.exec(begin);
      other.list();
      const busy = await api.post();
      assert.equal(busy.status, 503);
      assert.equal(busy.headers.get("retry-after"), "1");
      other.db.exec("ROLLBACK");
      assert.equal(other.list()[0].used, 20);
      assert.equal((await api.post()).status, 201);
      assert.equal(other.list()[0].used, 24);
      assert.equal(onError.mock.callCount(), 0);
    } finally {
      other.close();
      await api.stop();
      await rm(dir, { recursive: true, force: true });
    }
  });
}

test("Yarım kalan gövde sunucu hatası sayılmaz", { timeout: 5000 }, async t => {
  const onError = t.mock.fn();
  const api = await start(t, undefined, { onError });
  const arrived = once(api.server, "request");
  const client = request(api.base + "/reservations", {
    method: "POST", headers: { "Content-Type": "application/json", "Content-Length": 40 }
  });
  client.on("error", () => {});
  client.write("{");
  const [req] = await arrived;
  const closed = new Promise(resolve => req.once("close", resolve));
  client.destroy();
  await closed;
  assert.equal((await api.post()).status, 201);
  assert.equal(onError.mock.callCount(), 0);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  test(signal + " etkin satışın yanıtını bekler", { timeout: 8000 }, async t => {
    const written = Promise.withResolvers();
    const release = Promise.withResolvers();
    const closed = Promise.withResolvers();
    const api = await start(t, undefined, { afterWrite() {
      written.resolve();
      return release.promise;
    } });
    closeOnSignal(api.server, closed.resolve);
    const sale = fetch(api.base + "/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json", Connection: "close" },
      body: '{"room":"A","count":4}'
    });
    await written.promise;
    // İşleyiciyi sınar. İşletim sistemi sinyali gönderilmez.
    process.emit(signal);
    assert.equal(process.listenerCount(signal), 0);
    await assert.rejects(fetch(api.base + "/rooms"));
    release.resolve();
    assert.equal((await sale).status, 201);
    await closed.promise;
  });
}

test("store geçersiz kilit bekleme süresini reddeder, sıfırı kabul eder", t => {
  for (const badWait of [2147483648, Number.MAX_SAFE_INTEGER, -1, 1.5, NaN, Infinity, "250", null, "250; DROP TABLE rooms"]) {
    assert.throws(() => store(":memory:", badWait), RangeError);
  }
  const upper = store(":memory:", 2147483647);
  t.after(upper.close);
  assert.equal(upper.db.prepare("PRAGMA busy_timeout").get().timeout, 2147483647);
  const db = store(":memory:", 0);
  t.after(db.close);
  assert.equal(db.db.prepare("PRAGMA busy_timeout").get().timeout, 0);
  assert.equal(db.list().length, 2);
});

test("Sorgu dizgisi yol eşleşmesini bozmaz", async t => {
  const api = await start(t);
  const rooms = await fetch(api.base + "/rooms?min=5");
  assert.equal(rooms.status, 200);
  assert.equal((await rooms.json()).length, 2);
  const page = await fetch(api.base + "/?demo=1");
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-type"), /text\/html/);
  const method = await fetch(api.base + "/reservations?x=1");
  assert.equal(method.status, 405);
  assert.equal(method.headers.get("allow"), "POST");
  assert.equal((await fetch(api.base + "/bilinmeyen?min=5")).status, 404);
});
