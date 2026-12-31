import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

for (const together of [false, true]) {
  test(together ? "İki işin reddini baştan izle" : "Geç bağlanan işleyici", () => {
    const code = `
      const slow = new Promise(r => setImmediate(r));
      const fast = Promise.reject(new Error("Erken ret"));
      try {
        ${together ? "await Promise.all([slow, fast]);" : "await slow; await fast;"}
      } catch (error) { console.log(error.message); }
    `;
    const child = spawnSync(process.execPath,
      ["--unhandled-rejections=strict", "--input-type=module", "-e", code],
      { encoding: "utf8" });
    assert.equal(child.status, together ? 0 : 1);
    assert.match(together ? child.stdout : child.stderr, /Erken ret/);
  });
}
