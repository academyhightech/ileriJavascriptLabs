import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { store } from "./B14.mjs";

export function timeline(mode) {
  if (!["delete", "wal"].includes(mode)) throw new RangeError(mode);
  const dir = mkdtempSync(join(tmpdir(), "B14-"));
  const file = join(dir, "salon.sqlite");
  let reader, writer;
  try {
    writer = store(file, 0);
    const result = writer.db.prepare("PRAGMA journal_mode = " + mode).get();
    if (result.journal_mode !== mode) throw new Error("Günlük modu değişmedi");
    reader = store(file, 0);
    const read = () => reader.list()[0].used;
    reader.db.exec("BEGIN");
    const first = read();
    writer.db.exec("BEGIN IMMEDIATE");
    const updated = writer.reserve("A", 4).used;
    const before = read();
    let commit = "OK";
    try {
      writer.db.exec("COMMIT");
    } catch (error) {
      if (error.errcode !== 5) throw error;
      commit = "SQLITE_BUSY";
    }
    const same = read();
    reader.db.exec("COMMIT");
    // Başarısız COMMIT işlemi açık bıraktı. Satışı tekrarlamayın.
    if (commit === "SQLITE_BUSY") writer.db.exec("COMMIT");
    const fresh = read();
    return { mode, first, updated, before, commit, same, fresh };
  } finally {
    reader?.close();
    writer?.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}

if (import.meta.main) console.table(["delete", "wal"].map(timeline));
