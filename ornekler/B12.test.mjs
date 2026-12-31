import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { setTimeout as pause } from "node:timers/promises";
import { pool, retry, retryWithBudget, report, ServiceError, racePanel, parseRetryAfter } from "./B12.mjs";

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

test("Artan ve rastgele dağıtılmış bekleme süre bütçesini aşmaz", async () => {
  const waits = [];
  let clock = 0;
  let attempts = 0;
  const randomValues = [0, 1, 0.5];
  let rIndex = 0;
  const result = await retryWithBudget(() => {
    attempts++;
    if (attempts < 4) throw new ServiceError("HTTP 503");
    return "ok";
  }, {
    maxAttempts: 4,
    baseDelay: 40,
    maxDelay: 300,
    budgetMs: 300,
    random: () => randomValues[rIndex++],
    now: () => clock,
    wait: async ms => { waits.push(ms); clock += ms; }
  });
  assert.equal(result, "ok");
  assert.deepEqual(waits, [20, 80, 120]);
  assert.ok(waits[0] < waits[1] && waits[1] < waits[2]);
  assert.ok(clock <= 300);
});

test("Süre bütçesi dolunca bir sonraki bekleme başlamaz", async () => {
  const waits = [];
  let clock = 0;
  await assert.rejects(retryWithBudget(() => {
    clock += 40;
    throw new ServiceError("HTTP 503");
  }, {
    maxAttempts: 5,
    baseDelay: 50,
    budgetMs: 150,
    random: () => 1,
    now: () => clock,
    wait: async ms => { waits.push(ms); clock += ms; }
  }), ServiceError);
  assert.deepEqual(waits, [50]);
  assert.ok(clock <= 150);
});

test("Kalan süreye eşit bekleme başlamadan hata iletilir", async () => {
  const waits = [];
  let clock = 0;
  const failure = new ServiceError("HTTP 503");
  await assert.rejects(retryWithBudget(() => { throw failure; }, {
    baseDelay: 100,
    budgetMs: 100,
    random: () => 1,
    now: () => clock,
    wait: async ms => { waits.push(ms); clock += ms; }
  }), error => error === failure);
  assert.deepEqual(waits, []);
});

test("Yavaş okuma süre bütçesi dolunca kesilir", async () => {
  for (const slowAttempt of [1, 2]) {
    let calls = 0;
    let slowSignal;
    const began = performance.now();
    await assert.rejects(retryWithBudget(signal => {
      if (++calls < slowAttempt) throw new ServiceError();
      slowSignal = signal;
      return pause(5000, "geç", { signal });
    }, { baseDelay: 1, budgetMs: 100 }), { name: "TimeoutError" });
    assert.equal(calls, slowAttempt);
    assert.equal(slowSignal.aborted, true);
    assert.ok(performance.now() - began < 2500);
  }
});

test("Sinyali dinlemeyen okumanın geç sonucu kabul edilmez", async () => {
  let calls = 0;
  await assert.rejects(retryWithBudget(async () => {
    calls++;
    await pause(100);
    return "geç";
  }, { budgetMs: 20 }), { name: "TimeoutError" });
  assert.equal(calls, 1);
});

test("Kullanıcı iptali bütçeli okumayı kendi nedeniyle keser", async () => {
  const controller = new AbortController();
  const started = Promise.withResolvers();
  let calls = 0;
  const result = retryWithBudget(signal => {
    calls++;
    started.resolve();
    return pause(5000, undefined, { signal });
  }, { signal: controller.signal, budgetMs: 4000 });
  await started.promise;
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(calls, 1);
});

test("Retry-After başlığı okunur ve süre bütçesi içinde uygulanır", async t => {
  const waits = [];
  let clock = 0;
  let calls = 0;
  const stub = t.mock.method(globalThis, "fetch", async () => {
    calls++;
    if (calls === 1) return new Response(null, { status: 503, headers: { "Retry-After": "1" } });
    return Response.json({ ok: true });
  });
  try {
    const data = await retryWithBudget(s => report("/report", s), {
      baseDelay: 50,
      budgetMs: 1200,
      random: () => 0,
      now: () => clock,
      wait: async ms => { waits.push(ms); clock += ms; }
    });
    assert.deepEqual(data, { ok: true });
    assert.deepEqual(waits, [1000]);
  } finally {
    stub.mock.restore();
  }
  assert.equal(parseRetryAfter("2"), 2000);
  assert.equal(parseRetryAfter("Sat, 01 Jan 2027 00:00:05 GMT", () => Date.parse("Sat, 01 Jan 2027 00:00:00 GMT")), 5000);
  assert.equal(parseRetryAfter("geçersiz"), null);
});

test("Tekrarlanabilir olmayan işlem 503 alsa da yinelenmez", async () => {
  let calls = 0;
  const waits = [];
  await assert.rejects(retryWithBudget(() => {
    calls++;
    throw new ServiceError("HTTP 503");
  }, {
    idempotent: false,
    wait: async ms => { waits.push(ms); }
  }), ServiceError);
  assert.equal(calls, 1);
  assert.deepEqual(waits, []);
});

test("Sahte saat gerçek duvar saatinden bağımsız bütçe uygular", async () => {
  let clock = 0;
  let attempts = 0;
  const waits = [];
  const result = await retryWithBudget(async () => {
    attempts++;
    await pause(25);
    if (attempts < 3) throw new ServiceError("HTTP 503");
    return "ok";
  }, {
    maxAttempts: 4,
    baseDelay: 2,
    budgetMs: 10,
    random: () => 0,
    now: () => clock,
    wait: async ms => { waits.push(ms); clock += ms; },
    createTimeoutSignal: () => null
  });
  assert.equal(result, "ok");
  assert.equal(attempts, 3);
  assert.deepEqual(waits, [1, 2]);
});

test("Bekleme sırasında kullanıcı iptali yeni denemeyi başlatmaz", async () => {
  const controller = new AbortController();
  const waiting = Promise.withResolvers();
  let calls = 0;
  const result = retryWithBudget(() => {
    calls++;
    throw new ServiceError("HTTP 503");
  }, {
    signal: controller.signal,
    baseDelay: 200,
    budgetMs: 4000,
    random: () => 1,
    wait: async (ms, value, options) => {
      waiting.resolve();
      return pause(ms, value, options);
    }
  });
  await waiting.promise;
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(calls, 1);
});

test("Retry-After kalan süre bütçesini aşarsa bekleme başlamaz", async () => {
  let calls = 0;
  const waits = [];
  const failure = new ServiceError("HTTP 503", 5000);
  await assert.rejects(retryWithBudget(() => {
    calls++;
    throw failure;
  }, {
    baseDelay: 50,
    budgetMs: 500,
    random: () => 0,
    wait: async ms => { waits.push(ms); }
  }), error => error === failure);
  assert.equal(calls, 1);
  assert.deepEqual(waits, []);
});

test("Süre aşımı, kullanıcı iptali ve 503 ayrı hata ve deneme sayısı üretir", async () => {
  let timeoutCalls = 0;
  await assert.rejects(retryWithBudget(signal => {
    timeoutCalls++;
    return pause(500, undefined, { signal });
  }, { budgetMs: 10 }), { name: "TimeoutError" });
  assert.equal(timeoutCalls, 1);

  const controller = new AbortController();
  let cancelCalls = 0;
  const cancelled = retryWithBudget(signal => {
    cancelCalls++;
    controller.abort();
    signal.throwIfAborted();
  }, { signal: controller.signal, budgetMs: 1000 });
  await assert.rejects(cancelled, { name: "AbortError" });
  assert.equal(cancelCalls, 1);

  let busyCalls = 0;
  await assert.rejects(retryWithBudget(() => {
    busyCalls++;
    throw new ServiceError("HTTP 503");
  }, { maxAttempts: 3, baseDelay: 1, budgetMs: 500, random: () => 0 }),
  error => error instanceof ServiceError && error.name === "Error" && error.message === "HTTP 503");
  assert.equal(busyCalls, 3);
});

test("Erken ret ayrı süreçlerde çıkış kodunu ve iptali doğrular", () => {
  const script = fileURLToPath(new URL("./B12.erken.mjs", import.meta.url));
  const run = mode => spawnSync(
    process.execPath,
    ["--unhandled-rejections=throw", script, mode],
    { encoding: "utf8" }
  );

  const sequential = run("sirali");
  assert.equal(sequential.status, 1);
  assert.match(sequential.stderr, /Erken ret/);

  const combined = run("all");
  assert.equal(combined.status, 0, combined.stderr);
  assert.equal(combined.stdout.trim(), "yakalandı: Erken ret | slow bitti");

  const aborted = run("iptal");
  assert.equal(aborted.status, 0, aborted.stderr);
  assert.equal(aborted.stdout.trim(), "yakalandı: Erken ret | slow iptal");
});

test("Kipsiz çalıştırma üç kipi hata iletisiyle özetler", () => {
  const script = fileURLToPath(new URL("./B12.erken.mjs", import.meta.url));
  const child = spawnSync(process.execPath, [script], {
    encoding: "utf8",
    env: { ...process.env, FORCE_COLOR: "0" }
  });
  assert.equal(child.status, 0, child.stderr);
  assert.deepEqual(child.stdout.trim().split("\n"), [
    "sirali -> çıkış: 1 | Error: Erken ret",
    "all -> çıkış: 0 | yakalandı: Erken ret | slow bitti",
    "iptal -> çıkış: 0 | yakalandı: Erken ret | slow iptal"
  ]);
});
