import test from "node:test";
import assert from "node:assert/strict";
import { pool, retry, ServiceError } from "../B12.mjs";

export function grades(ids, read, signal) {
  return pool(ids, (id, s) => retry(token => read(id, token), s, 0), signal);
}

test("Aynı numara iki ayrı satırda yer alabilir", async () => {
  const seen = [];
  const result = await grades([4, 3, 4, 2, 1], id => {
    seen.push(id);
    return id * 10;
  }, new AbortController().signal);
  assert.deepEqual(result, [40, 30, 40, 20, 10]);
  assert.equal(seen.length, 5);
});

test("Yalnızca geçici hata veren okuma yinelenir", async () => {
  const attempts = [0, 0];
  const result = await grades([0, 1], id => {
    attempts[id]++;
    if (id === 0 && attempts[id] === 1) throw new ServiceError();
    return id;
  }, new AbortController().signal);
  assert.deepEqual(result, [0, 1]);
  assert.deepEqual(attempts, [2, 1]);
});

test("Kalıcı hata ilk çağrıda olduğu gibi iletilir", async () => {
  const failure = new Error("Geçersiz öğrenci numarası");
  let calls = 0;
  const result = grades([42], () => {
    calls++;
    throw failure;
  }, new AbortController().signal);
  await assert.rejects(result, error => error === failure);
  assert.equal(calls, 1);
});

test("İki okuma sürerken kullanıcı iptal eder", async () => {
  const controller = new AbortController();
  const seen = [];
  const gate = Promise.withResolvers();
  const pending = grades([1, 2, 3, 4, 5], (id, signal) => {
    assert.equal(signal, controller.signal);
    seen.push(id);
    return gate.promise;
  }, controller.signal);
  controller.abort();
  gate.resolve(10);
  await assert.rejects(pending, { name: "AbortError" });
  assert.deepEqual(seen, [1, 2]);
});
