import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";
import { pool, retry, report, ServiceError, racePanel } from "./B12.mjs";

test("Beş salon, en fazla iki etkin iş ve girdi sırası", async () => {
  const rooms = [..."ABCDE"];
  const started = [], finished = [];
  const gates = rooms.map(() => Promise.withResolvers());
  const ready = rooms.map(() => Promise.withResolvers());
  let peak = 0;
  const result = pool(rooms, async room => {
    const i = rooms.indexOf(room);
    started.push(room);
    peak = Math.max(peak, started.length - finished.length);
    ready[i].resolve();
    await gates[i].promise;
    finished.push(room);
    return room + "!";
  }, new AbortController().signal);
  assert.deepEqual(started, ["A", "B"]);
  for (const i of [1, 2, 3, 4, 0]) {
    await ready[i].promise;
    gates[i].resolve();
  }
  assert.deepEqual(await result, rooms.map(room => room + "!"));
  assert.deepEqual(finished, [..."BCDEA"]);
  assert.deepEqual(started, rooms);
  assert.equal(peak, 2);
});

test("İptali dikkate almayan işler dönünce de yeni iş başlamaz", async () => {
  const controller = new AbortController();
  const started = [];
  const gate = Promise.withResolvers();
  const read = room => { started.push(room); return gate.promise; };
  const result = pool([..."ABCDE"], read, controller.signal);
  controller.abort();
  gate.resolve();
  await assert.rejects(result, { name: "AbortError" });
  await assert.rejects(pool(["F"], read, controller.signal), { name: "AbortError" });
  assert.deepEqual(started, ["A", "B"]);
});

test("Bir görev durunca diğeri kalan salonu alır, havuz hatayı iletir", async () => {
  const failure = new Error("A okunamadı");
  const started = [];
  const result = pool(["A", "B", "C"], async room => {
    started.push(room);
    if (room === "A") throw failure;
    return room;
  }, new AbortController().signal);
  await assert.rejects(result, error => error === failure);
  assert.deepEqual(started, ["A", "B", "C"]);
});

test("Süre dolunca iki bekleme de kesilir", async () => {
  let count = 0;
  await assert.rejects(pool([1, 2, 3], (_, signal) => {
    count++;
    return pause(1000, undefined, { signal });
  }, AbortSignal.timeout(5)), { name: "TimeoutError" });
  assert.equal(count, 2);
});

test("503 için en çok bir tekrar", async () => {
  let attempts = 0;
  const get = () => {
    attempts++;
    if (attempts < 2) throw new ServiceError();
    return 42;
  };
  const { signal } = new AbortController();
  assert.equal(await retry(get, signal, 0), 42);
  assert.equal(attempts, 2);
  attempts = 0;
  await assert.rejects(retry(() => {
    attempts++;
    throw new ServiceError();
  }, signal, 0), ServiceError);
  assert.equal(attempts, 2);
});

test("HTTP durum kodu kararı değiştirir", async t => {
  for (const status of [400, 503]) {
    const { signal } = new AbortController();
    const stub = t.mock.method(globalThis, "fetch", async (url, options) => {
      assert.equal(url, "/report");
      assert.equal(options.signal, signal);
      return new Response(null, { status });
    });
    await assert.rejects(retry(s => report("/report", s),
      signal, 0), new RegExp("HTTP " + status));
    assert.equal(stub.mock.callCount(), status === 503 ? 2 : 1);
    stub.mock.restore();
  }
});

test("Beklerken iptal ikinci denemeyi önler", async () => {
  const controller = new AbortController();
  let calls = 0;
  const result = retry(() => {
    calls++;
    throw new ServiceError();
  }, controller.signal);
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(calls, 1);
});

test("İkinci denemede süre dolarsa asıl neden korunur", async () => {
  const controller = new AbortController();
  const started = Promise.withResolvers();
  let calls = 0;
  const result = retry(signal => {
    if (++calls === 1) throw new ServiceError();
    started.resolve();
    return pause(1000, undefined, { signal });
  }, controller.signal, 0);
  await started.promise;
  controller.abort(new DOMException("Süre doldu", "TimeoutError"));
  await assert.rejects(result, { name: "TimeoutError" });
  assert.equal(calls, 2);
});

test("Yedi iptal edilir, geç gelen yanıt beşi değiştirmez", async () => {
  const shown = [];
  const gate = Promise.withResolvers();
  let first;
  const search = racePanel((count, signal) => {
    if (count === 5) return 5;
    first = signal;
    return gate.promise;
  }, value => shown.push(value));
  const old = search(7);
  await search(5);
  assert.equal(first.aborted, true);
  gate.resolve(7);
  await old;
  assert.deepEqual(shown, [5]);
});
