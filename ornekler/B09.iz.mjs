import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { createHandler } from "./B09.mjs";
import { measure } from "./B07.mjs";

export class ScanError extends Error {
  constructor(id, cause) {
    super("Tarama tamamlanamadı", { cause });
    this.name = "ScanError";
    this.id = id;
  }
}

export function withId(next) {
  return (req, res) => {
    const id = randomUUID();
    res.setHeader("X-Request-Id", id);
    return next(req, res, id);
  };
}

export function traced(scan = measure, onError = () => {}) {
  return createServer(withId((req, res, id) => {
    const handle = createHandler(async n => {
      try {
        return await scan(n);
      } catch (cause) {
        const error = new ScanError(id, cause);
        Promise.resolve().then(() => onError(error)).catch(() => {
          console.error("Kayıt başarısız", id);
        });
        throw error;
      }
    });
    return handle(req, res);
  }));
}

export function shutdown(server, grace = 5000) {
  return new Promise((resolve, reject) => {
    server.close(error => {
      clearTimeout(timer);
      if (error) reject(error);
      else resolve();
    });
    const timer = setTimeout(() => {
      server.closeAllConnections();
    }, grace);
  });
}

if (import.meta.main) {
  const server = traced(n => {
    if (n === 7) throw new Error("/private/archive.json");
    return measure(n);
  }, e => console.error(e.id, e.name, e.cause.message));
  server.listen(8091, "127.0.0.1", () => {
    console.log("http://127.0.0.1:8091/report?n=7");
    process.once("SIGINT", async () => {
      await shutdown(server);
      console.log("Sunucu kapandı");
    });
  });
}
