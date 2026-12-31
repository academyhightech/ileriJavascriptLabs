import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, rmdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

function rooms(path) {
  const { snapshot, nodes, strings } = JSON.parse(readFileSync(path, "utf8"));
  const fields = snapshot.meta.node_fields;
  const type = fields.indexOf("type");
  const name = fields.indexOf("name");
  const object = snapshot.meta.node_types[type].indexOf("object");
  assert.ok(type >= 0 && name >= 0 && object >= 0);
  let count = 0;
  for (let i = 0; i < nodes.length; i += fields.length) {
    if (nodes[i + type] === object && strings[nodes[i + name]] === "SalonKaydi") count++;
  }
  return count;
}

for (const [mode, expected] of [["sizinti", 5], ["temiz", 0]]) {
  test("B13 dinleyici ve SalonKaydi sayısı · " + mode, () => {
    const script = fileURLToPath(new URL("./B13.teshis.mjs", import.meta.url));
    const run = spawnSync(process.execPath, [script, mode], { encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    const { path, listeners } = JSON.parse(run.stdout);
    try {
      assert.equal(listeners, expected);
      assert.equal(rooms(path), expected);
    } finally {
      rmSync(path);
      // Yalnızca deneyin oluşturduğu boş dizini kaldır.
      rmdirSync(dirname(path));
    }
  });
}
