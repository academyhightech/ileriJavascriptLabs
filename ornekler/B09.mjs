import { createServer } from "node:http";
import { measure } from "./B07.mjs";
import { report } from "./B08.report.mjs";

function send(res, status, body, headers = {}) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    ...headers
  });
  res.end(data);
}

function readSize(query) {
  const values = new URLSearchParams(query).getAll("n");
  if (values.length !== 1 || !/^[1-9][0-9]{0,5}$/.test(values[0])) return null;
  const n = Number(values[0]);
  return n <= 100_000 ? n : null;
}

export function createService(scan = measure) {
  return createServer(createHandler(scan));
}

export function createHandler(scan = measure) {
  return async (req, res) => {
    const [path] = req.url.split("?", 1);
    if (path !== "/report") return send(res, 404, { error: "NOT_FOUND" });
    if (req.method !== "GET") {
      return send(res, 405, { error: "METHOD" }, { Allow: "GET" });
    }
    const n = readSize(req.url.slice(path.length));
    if (n === null) return send(res, 400, { error: "INVALID_N" });
    try {
      const result = await report(n, scan);
      send(res, 200, result);
    } catch {
      send(res, 500, { error: "SCAN_FAILED" });
    }
  };
}

if (import.meta.main) {
  createService().listen(8090, "127.0.0.1", () => {
    console.log("http://127.0.0.1:8090/report?n=7");
  });
}
