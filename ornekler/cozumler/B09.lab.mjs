import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { report } from "../B08.report.mjs";

function integer(params, key, low, high, fallback = null) {
  const values = params.getAll(key);
  if (values.length === 0) return fallback;
  if (values.length !== 1 || !/^(0|[1-9][0-9]{0,5})$/.test(values[0])) return null;
  const n = Number(values[0]);
  return n >= low && n <= high ? n : null;
}

function scanGroup(n, min) {
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (4 - (i % 5) >= min) count++;
  }
  return { count };
}

function rooms(scan = scanGroup) {
  return params => {
    const n = integer(params, "n", 1, 100_000);
    if (n === null) return { error: "INVALID_N" };
    const min = integer(params, "min", 1, 24, 3);
    if (min === null) return { error: "INVALID_MIN" };
    return report(n, size => scan(size, min));
  };
}

function grades(score = (correct, wrong) => 4 * correct - wrong) {
  return params => {
    const correct = integer(params, "correct", 0, 10);
    const wrong = integer(params, "wrong", 0, 10);
    if (correct === null || wrong === null || correct + wrong > 10) {
      return { error: "INVALID_GRADE" };
    }
    return { points: score(correct, wrong) };
  };
}

async function client(t, route, run) {
  const server = createServer(async (req, res) => {
    function send(status, body) {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      });
      res.end(JSON.stringify(body));
    }
    const [path] = req.url.split("?", 1);
    if (path !== route) return send(404, { error: "NOT_FOUND" });
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return send(405, { error: "METHOD" });
    }
    try {
      const body = await run(new URLSearchParams(req.url.slice(path.length)));
      send(body.error ? 400 : 200, body);
    } catch {
      send(500, { error: route === "/report" ? "SCAN_FAILED" : "GRADE_FAILED" });
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server[Symbol.asyncDispose]());
  const base = "http://127.0.0.1:" + server.address().port;
  return async (path, status, body, method = "GET") => {
    const res = await fetch(base + path, { method });
    assert.equal(res.status, status, path);
    assert.equal(res.headers.get("content-type"), "application/json");
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(res.headers.get("allow"), status === 405 ? "GET" : null);
    assert.deepEqual(await res.json(), body, path);
  };
}

test("Varsayılan grup ve iki uç dahil dört grup büyüklüğü", async t => {
  const check = await client(t, "/report", rooms());
  for (const [suffix, suitable] of [
    ["", 2], ["&min=1", 4], ["&min=3", 2], ["&min=5", 0], ["&min=24", 0]
  ]) {
    await check("/report?n=5" + suffix, 200, { scanned: 5, suitable });
  }
});

test("Eksik min ile boş min ayrılır, hatalı sorguda tarama yoktur", async t => {
  const calls = [];
  const check = await client(t, "/report", rooms((...args) => calls.push(args)));
  for (const value of ["", "0", "25", "03", "3.5", "3x", "3&min=3", "2&%6Din=1"]) {
    await check("/report?n=5&min=" + value, 400, { error: "INVALID_MIN" });
  }
  for (const query of ["min=1", "n=0&min=0", "n=5&n=5", "n=100001"]) {
    await check("/report?" + query, 400, { error: "INVALID_N" });
  }
  assert.deepEqual(calls, []);
});

test("Yol ve yöntem sorgudan önce denetlenir", async t => {
  const check = await client(t, "/report", rooms());
  await check("/other", 404, { error: "NOT_FOUND" }, "POST");
  await check("/report", 405, { error: "METHOD" }, "POST");
});

test("Başarısız taramadan sonra yeni grup kendi eşiğini kullanır", async t => {
  const calls = [];
  const check = await client(t, "/report", rooms(async (n, min) => {
    calls.push([n, min]);
    if (min === 2) throw new Error("İç ayrıntı");
    return scanGroup(n, min);
  }));
  await check("/report?n=5&min=2", 500, { error: "SCAN_FAILED" });
  await check("/report?n=%35", 200, { scanned: 5, suitable: 2 });
  assert.deepEqual(calls, [[5, 2], [5, 3]]);
});

test("Sıfır, boş bırakılan sorular ve tam on yanıt kabul edilir", async t => {
  const check = await client(t, "/grade", grades());
  for (const [correct, wrong, points] of [[0, 0, 0], [0, 2, -2], [8, 2, 30], [10, 0, 40]]) {
    await check(`/grade?correct=${correct}&wrong=${wrong}`, 200, { points });
  }
});

test("Eksik, yinelenen veya toplamı aşan yanıtlar puanlanmaz", async t => {
  const calls = [];
  const check = await client(t, "/grade", grades((...args) => calls.push(args)));
  for (const query of ["wrong=2", "correct=8", "correct=&wrong=2",
    "correct=8&wrong=3", "correct=0&correct=0&wrong=1", "correct=1&wrong=2&wrong=2"]) {
    await check("/grade?" + query, 400, { error: "INVALID_GRADE" });
  }
  assert.deepEqual(calls, []);
});
