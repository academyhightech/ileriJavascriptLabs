import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const files = new Set(["B07.html", "B07.mjs", "B07.worker.mjs", "B07.page.mjs",
  "B07.aktar.mjs", "B07.posta.mjs", "B07.csv.mjs"]);
export const server = createServer(async (req, res) => {
  const file = req.url === "/" ? "B07.html" : req.url.slice(1);
  if (!files.has(file)) return res.writeHead(404).end();
  try {
    const body = await readFile(new URL(file, import.meta.url));
    const type = file.endsWith(".html") ? "text/html" : "text/javascript";
    res.writeHead(200, { "Content-Type": type + "; charset=utf-8" }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
if (import.meta.main) {
  server.listen(8077, "127.0.0.1", () => console.log("http://127.0.0.1:8077/"));
}
