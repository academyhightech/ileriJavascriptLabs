import test from "node:test";
import assert from "node:assert/strict";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";

for (const abort of [false, true]) {
  test(abort ? "Aktarımı iptal et" : "Kaynağın hatasını koru", async () => {
    const controller = new AbortController();
    const failure = new Error("Kaynak okunamadı");
    const input = new Readable({ read() {} });
    const output = new Writable({
      write(chunk, encoding, done) { done(); }
    });
    const result = pipeline(input, output, { signal: controller.signal });
    input.push("A");
    if (abort) controller.abort();
    else input.destroy(failure);
    await assert.rejects(result, e => abort ? e.name === "AbortError" : e === failure);
    assert.ok(input.closed);
    assert.ok(output.closed);
  });
}
