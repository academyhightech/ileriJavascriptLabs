import { createServer } from "node:http";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { countFits } from "./B07.mjs";

function calculate(n, post) {
  post("start");
  return countFits(n);
}

function offload(n) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: n });
    worker.on("message", value => {
      if (value === "start") process.send(value);
      else resolve(value);
    });
    worker.once("error", reject);
    worker.once("exit", code => reject(new Error("İşçi çıkışı " + code)));
  });
}

if (!isMainThread) {
  const count = calculate(workerData, msg => parentPort.postMessage(msg));
  parentPort.postMessage(count);
} else if (process.send) {
  let busy = false;
  const server = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/health") return res.end(JSON.stringify({ busy }));
    if (req.url !== "/scan" || busy || req.method !== "GET") {
      res.writeHead(400).end("{}");
      return;
    }
    busy = true;
    try {
      const n = 200_000_000;
      const count = process.argv[2] === "worker"
        ? await offload(n)
        : calculate(n, msg => process.send(msg));
      res.end(JSON.stringify({ count }));
    } catch {
      res.writeHead(500).end("{}");
    } finally {
      busy = false;
    }
  });
  server.listen(0, "127.0.0.1", () => process.send(server.address().port));
}
