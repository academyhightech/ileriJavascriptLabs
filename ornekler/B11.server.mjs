import { build } from "esbuild";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { basename } from "node:path";
import { createServer } from "node:http";
import { createHandler } from "./B09.mjs";

export async function createDemo(lab = false) {
  const dir = new URL("./", import.meta.url);
  const result = await build({
    absWorkingDir: fileURLToPath(dir),
    entryPoints: lab ? {
      react: "cozumler/B11.react.tsx", vue: "cozumler/B11.vue.ts",
      angular: "cozumler/B11.angular.ts"
    } : { race: "B11.yaris.tsx", react: "B11.react.tsx", vue: "B11.vue.ts", angular: "B11.angular.ts" },
    alias: { vue: "vue/dist/vue.esm-bundler.js" },
    define: {
      "process.env.NODE_ENV": '"production"',
      __VUE_OPTIONS_API__: "true",
      __VUE_PROD_DEVTOOLS__: "false",
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false"
    },
    bundle: true, format: "esm", outdir: "dist", write: false
  });
  const files = new Map(result.outputFiles.map(f => ["/" + basename(f.path), f.contents]));
  files.set("/", await readFile(new URL(lab ? "cozumler/B11.html" : "B11.html", dir)));
  const handle = createHandler();
  return createServer((req, res) => {
    if (!files.has(req.url)) return handle(req, res);
    res.setHeader("Content-Type", (req.url === "/" ? "text/html" : "text/javascript") + "; charset=utf-8");
    res.end(files.get(req.url));
  });
}

if (import.meta.main) {
  (await createDemo()).listen(8111, "127.0.0.1", () => console.log("http://127.0.0.1:8111/"));
}
