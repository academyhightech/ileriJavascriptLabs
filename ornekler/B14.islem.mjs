import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { shutdown } from "./B09.iz.mjs";
import { service, store } from "./B14.mjs";

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Satış kimliğini, talebi ve sonucu dolulukla aynı işlemde saklar.
export function ledger(file) {
  const rooms = store(file);
  const { db } = rooms;
  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      sale TEXT PRIMARY KEY, room TEXT NOT NULL,
      count INTEGER NOT NULL, used INTEGER NOT NULL
    ) STRICT
  `);
  const find = db.prepare("SELECT * FROM sales WHERE sale = ?");
  const insert = db.prepare("INSERT INTO sales VALUES (?, ?, ?, ?)");

  function decide(sale, room, count) {
    const old = find.get(sale);
    if (old) return old.room === room && old.count === count ? [200, old] : [422];
    const row = rooms.reserve(room, count);
    if (!row) return [409];
    insert.run(sale, room, count, row.used);
    return [201, { sale, room, count, used: row.used }];
  }

  function sell(sale, room, count) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = decide(sale, room, count);
      db.exec("COMMIT");
      return result;
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw error;
    }
  }
  return { ...rooms, sell };
}

export function safeService(file, hooks = {}) {
  return service(file, {
    ...hooks,
    open: ledger,
    sell(db, { room, count }, req) {
      const raw = req.headers["idempotency-key"];
      return typeof raw === "string" && uuid.test(raw)
        ? db.sell(raw.toLowerCase(), room, count)
        : [400];
    }
  });
}

// Gişeyi ayrı süreçte açar. onStage, yazmadan önce ve sonra süreci bekletebilir.
export async function openDesk(file, onStage = () => {}) {
  const child = fork(import.meta.filename, [file], { execArgv: [] });
  const exit = once(child, "exit");
  const ready = Promise.withResolvers();
  exit.then(([code]) => ready.reject(new Error("Gişe erken kapandı: " + code)), ready.reject);
  child.on("message", async ({ port, stage, turn }) => {
    if (port) return ready.resolve(port);
    await onStage(stage);
    if (turn && child.connected) child.send(turn);
  });
  const base = "http://127.0.0.1:" + await ready.promise;
  return {
    rooms: async () => (await fetch(base + "/rooms")).json(),
    async sell(sale, room, count, signal = AbortSignal.timeout(8000)) {
      const res = await fetch(base + "/reservations", {
        method: "POST", signal,
        headers: { "Content-Type": "application/json", "Idempotency-Key": sale },
        body: JSON.stringify({ room, count })
      });
      return { status: res.status, retry: res.headers.get("retry-after"), body: await res.json() };
    },
    async stop() {
      if (child.connected) child.send("stop");
      return (await exit)[0];
    },
    kill() {
      child.kill("SIGKILL");
      return exit;
    }
  };
}

function runDesk(file) {
  const waiting = new Map();
  let turn = 0;
  const pause = stage => new Promise(resolve => {
    waiting.set(++turn, resolve);
    process.send({ stage, turn });
  });
  const server = safeService(file, {
    async beforeWrite() {
      await pause("before");
      process.send({ stage: "writing" });
    },
    afterWrite: () => pause("written")
  });
  process.on("message", async message => {
    if (message === "stop") {
      await shutdown(server);
      process.disconnect();
    } else {
      waiting.get(message)();
      waiting.delete(message);
    }
  });
  process.on("disconnect", () => process.exit());
  server.listen(0, "127.0.0.1", () => process.send({ port: server.address().port }));
}

async function trial() {
  const dir = await mkdtemp(join(tmpdir(), "B14-islem-"));
  const file = join(dir, "salon.sqlite");
  let onStage = () => {};
  const desk = await openDesk(file, stage => onStage(stage));
  const used = async () => (await desk.rooms())[1].used;
  try {
    const sale = randomUUID();
    const client = new AbortController();
    onStage = stage => { if (stage === "written") client.abort(); };
    const lost = await desk.sell(sale, "B", 4, client.signal).catch(error => error.name);
    console.log("Yanıt kayboldu   ", lost, "B", await used());
    onStage = () => {};
    console.log("Aynı satış       ", (await desk.sell(sale, "B", 4)).status, "B", await used());
    console.log("Farklı gövde     ", (await desk.sell(sale, "B", 5)).status, "B", await used());

    const next = randomUUID();
    const other = new DatabaseSync(file);
    other.exec("BEGIN IMMEDIATE");
    let delay;
    onStage = stage => {
      if (stage !== "writing") return;
      const start = performance.now();
      delay = desk.rooms().then(() => Math.round(performance.now() - start));
    };
    const busy = await desk.sell(next, "B", 4);
    console.log("Kilit varken     ", busy.status, "Retry-After", busy.retry,
      "GET /rooms", await delay, "ms");
    other.exec("ROLLBACK");
    other.close();
    onStage = () => {};
    console.log("Kilit kalktı     ", (await desk.sell(next, "B", 4)).status, "B", await used());
  } finally {
    await desk.stop();
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

if (import.meta.main) {
  if (process.send && process.argv[2]) runDesk(process.argv[2]);
  else await trial();
}
