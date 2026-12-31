import test from "node:test";
import assert from "node:assert/strict";
import { timeline } from "./B14.yalitim.mjs";

for (const [mode, commit] of [["delete", "SQLITE_BUSY"], ["wal", "OK"]]) {
  test(mode + " modunda açık okuma 20, yeni okuma 24 görür", () => {
    assert.deepEqual(timeline(mode), {
      mode, first: 20, updated: 24, before: 20, commit, same: 20, fresh: 24
    });
  });
}
