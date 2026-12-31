import { setTimeout as pause } from "node:timers/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

async function runMode(mode) {
  const controller = new AbortController();
  const events = [];
  const slow = pause(20, "A", { signal: controller.signal })
    .then(() => { events.push("slow bitti"); })
    .catch(error => {
      if (error.name === "AbortError") events.push("slow iptal");
      else throw error;
    });
  const fast = pause(5).then(() => {
    throw new Error("Erken ret");
  });

  try {
    if (mode === "sirali") {
      await slow;
      await fast;
    } else {
      await Promise.all([slow, fast]);
    }
  } catch (error) {
    events.push("yakalandı: " + error.message);
    if (mode === "iptal") controller.abort();
  }
  await Promise.allSettled([slow]);
  console.log(events.join(" | "));
}

if (import.meta.main) {
  const mode = process.argv[2];
  if (mode === "sirali" || mode === "all" || mode === "iptal") {
    await runMode(mode);
  } else {
    const script = fileURLToPath(import.meta.url);
    for (const item of ["sirali", "all", "iptal"]) {
      const child = spawnSync(
        process.execPath,
        ["--unhandled-rejections=throw", script, item],
        { encoding: "utf8" }
      );
      const lines = (child.stdout || child.stderr).trim().split(/\r?\n/);
      const output = lines.find(line => line.startsWith("Error:")) ?? lines[0];
      console.log(item, "->", "çıkış:", child.status, "|", output);
    }
  }
}
