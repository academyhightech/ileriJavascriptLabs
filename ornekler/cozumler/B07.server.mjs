import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export function demo(exam = true) {
  const files = new Map([
    ["/", "../B07.html"],
    ["/B07.page.mjs", "../B07.page.mjs"],
    ["/B07.worker.mjs", "../B07.worker.mjs"],
    ["/B07.mjs", exam ? "./B07.sinav.mjs" : "../B07.mjs"]
  ]);
  return createServer(async (req, res) => {
    const file = files.get(req.url);
    if (!file) return res.writeHead(404).end();
    try {
      let body = await readFile(new URL(file, import.meta.url), "utf8");
      const html = file.endsWith(".html");
      if (html && exam) {
        body = body.replaceAll("Salon tarama deneyi", "Sınav başarı deneyi")
          .replace("Uygun", "Başarılı")
          .replace(/<option[\s\S]*?<\/select>/, [60, 61, 101, 202].map(n =>
            `<option value="${n}">${n}</option>`).join("") + "</select>");
      }
      const type = html ? "text/html" : "text/javascript";
      res.writeHead(200, { "Content-Type": type + "; charset=utf-8" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  demo().listen(8078, "127.0.0.1", () => console.log("http://127.0.0.1:8078/"));
}
