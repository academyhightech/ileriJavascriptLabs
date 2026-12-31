import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export function roomQueue() {
  const tails = new Map();
  return function enqueue(room, work) {
    const previous = tails.get(room) ?? Promise.resolve();
    const result = previous.then(work);
    const tail = result.catch(() => {});
    tails.set(room, tail);
    return result.finally(() => {
      if (tails.get(room) === tail) tails.delete(room);
    });
  };
}

// Bellekteki iki gişeyi aynı başlangıçtan yürütür.
export async function experiment(serial) {
  let used = 20;
  const reads = [];
  const gate = Promise.withResolvers();
  const enqueue = roomQueue();
  async function sell() {
    const before = used;
    reads.push(before);
    if (reads.length === 2) gate.resolve();
    if (serial) gate.resolve();
    await gate.promise;
    if (before + 4 > 24) return 409;
    used = before + 4;
    return 201;
  }
  const start = () => serial ? enqueue("A", sell) : sell();
  const codes = await Promise.all([start(), start()]);
  return { reads, codes, used };
}

export function store(file) {
  const db = new DatabaseSync(file, { timeout: 2000 });
  db.exec(`
    CREATE TABLE IF NOT EXISTS rooms (
      id TEXT PRIMARY KEY, capacity INTEGER NOT NULL,
      used INTEGER NOT NULL CHECK (used BETWEEN 0 AND capacity)
    ) STRICT;
    INSERT OR IGNORE INTO rooms VALUES ('A',24,20), ('B',32,12);
  `);
  const list = db.prepare("SELECT * FROM rooms ORDER BY id");
  const update = db.prepare(`
    UPDATE rooms SET used = used + ?
    WHERE id = ? AND used + ? <= capacity
    RETURNING id, used, capacity
  `);
  return {
    list: () => list.all(),
    reserve: (room, count) => update.get(count, room, count),
    close: () => db.close()
  };
}

async function parse(req) {
  const type = req.headers["content-type"]?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return 415;
  let bytes = 0;
  const parts = [];
  for await (const part of req.iterator({ destroyOnReturn: false })) {
    bytes += part.length;
    if (bytes > 1024) return 413;
    parts.push(part);
  }
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(parts));
    const body = JSON.parse(text);
    if (!body || !Object.hasOwn(body, "room") || !Object.hasOwn(body, "count")
        || Object.keys(body).length !== 2 || !["A", "B"].includes(body.room)
        || !Number.isSafeInteger(body.count) || body.count < 1 || body.count > 32) return 400;
    return body;
  } catch {
    return 400;
  }
}

const pages = new Map([
  ["/", ["B14.html", "text/html"]],
  ["/panel.js", ["B14.panel.mjs", "text/javascript"]],
  ["/worker.js", ["B14.worker.mjs", "text/javascript"]]
].map(([path, [file, type]]) => [path, [readFileSync(new URL(file, import.meta.url)), type]]));

export function service(file = ":memory:", { beforeWrite, afterWrite } = {}) {
  const db = store(file);
  const enqueue = roomQueue();
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Security-Policy", "default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'");
    const send = (code, data = {}) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    try {
      const local = "127.0.0.1:" + server.address()?.port;
      if (req.headers.host !== local ||
          (req.headers.origin && req.headers.origin !== "http://" + local)) return send(403);
      if (req.method === "GET" && pages.has(req.url)) {
        const [content, type] = pages.get(req.url);
        res.writeHead(200, { "Content-Type": type + "; charset=utf-8" });
        return res.end(content);
      }
      if (req.method === "GET" && req.url === "/rooms") return send(200, db.list());
      if (req.url !== "/reservations") return send(404);
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return send(405);
      }
      const body = await parse(req);
      if (typeof body === "number") {
        req.resume();
        return send(body);
      }
      const { room, count } = body;
      const row = await enqueue(room, async () => {
        await beforeWrite?.(room);
        return db.reserve(room, count);
      });
      if (!row) return send(409);
      await afterWrite?.(row);
      send(201, row);
    } catch {
      if (!res.headersSent) send(500);
    }
  });
  server.once("close", db.close);
  return server;
}

if (import.meta.main) {
  for (const serial of [false, true]) console.log(await experiment(serial));
  const file = process.argv[2] ?? join(homedir(), "ileri-js-B14.sqlite");
  service(file).listen(8114, "127.0.0.1", () => {
    console.log("http://127.0.0.1:8114/", file);
  });
}
