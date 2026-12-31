import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createService } from "./B09.mjs";

async function client(t, scan) {
  const server = createService(scan);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server[Symbol.asyncDispose]());
  const base = "http://127.0.0.1:" + server.address().port;
  return async (path, method = "GET") => {
    const res = await fetch(base + path, { method });
    assert.equal(res.headers.get("content-type"), "application/json");
    return { status: res.status, body: await res.json(), allow: res.headers.get("allow") };
  };
}

test("Gerçek tarama ve iki uç değer", async t => {
  const request = await client(t);
  for (const [n, suitable] of [[1, 1], [7, 4], [100000, 40000]]) {
    const res = await request("/report?n=" + n);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { scanned: n, suitable });
  }
});

test("Geçersiz sorgular taramayı başlatmaz", async t => {
  const calls = [];
  const request = await client(t, n => calls.push(n));
  for (const query of ["", "n=", "n=0", "n=07", "n=7x", "n=7.5", "n=-1",
    "n=1e2", "n=100001", "n=7&n=5", "n=7&%6E=7", "n=7?x", "?n=7"]) {
    const res = await request("/report?" + query);
    assert.equal(res.status, 400, query);
    assert.deepEqual(res.body, { error: "INVALID_N" });
  }
  assert.deepEqual(calls, []);
});

test("Yol ve yöntem hatalarının yanıtları farklıdır", async t => {
  const calls = [];
  const request = await client(t, n => calls.push(n));
  assert.deepEqual(await request("/other"), {
    status: 404, body: { error: "NOT_FOUND" }, allow: null
  });
  assert.deepEqual(await request("/report", "POST"), {
    status: 405, body: { error: "METHOD" }, allow: "GET"
  });
  assert.deepEqual(calls, []);
});

test("İç hata gizlenir, sonraki isteğe yanıt verilir", async t => {
  const request = await client(t, async n => {
    if (n === 7) throw new Error("Özel dosya yolu");
    return { count: 0 };
  });
  const failed = await request("/report?n=7");
  assert.equal(failed.status, 500);
  assert.deepEqual(failed.body, { error: "SCAN_FAILED" });
  const next = await request("/report?n=5");
  assert.equal(next.status, 200);
  assert.deepEqual(next.body, { scanned: 5, suitable: 0 });
});
