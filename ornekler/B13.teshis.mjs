import { EventEmitter } from "node:events";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeHeapSnapshot } from "node:v8";
import { openPanel } from "./B13.mjs";

class SalonKaydi {
  buffer = new Uint8Array(2 ** 21);
}

function visit(bus, clean) {
  const close = openPanel(bus, new SalonKaydi(), () => {});
  if (clean) close();
}

function capture(clean, directory) {
  const bus = new EventEmitter();
  globalThis.bus = bus;
  try {
    for (let i = 0; i < 5; i++) visit(bus, clean);
    const listeners = bus.listenerCount("update");
    const name = clean ? "B13-temiz" : "B13-sizinti";
    const path = writeHeapSnapshot(join(directory, name + ".heapsnapshot"));
    return { listeners, path };
  } finally {
    delete globalThis.bus;
  }
}

if (import.meta.main) {
  const mode = process.argv[2];
  if (!["sizinti", "temiz"].includes(mode)) {
    throw new Error("Bir koşul seçin: sizinti veya temiz");
  }
  const directory = mkdtempSync(join(tmpdir(), "B13-"));
  console.log(JSON.stringify(capture(mode === "temiz", directory)));
}
