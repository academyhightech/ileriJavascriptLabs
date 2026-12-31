import test from "node:test";
import assert from "node:assert/strict";
import { score } from "./B11.lab.ts";
import { searchSize } from "../B11.ts";

test("Tam sınav ve boş sınav", () => {
  assert.equal(score({ correct: 8, wrong: 2 }), "Puan: 30 · Boş: 0");
  assert.equal(score({ correct: 0, wrong: 0 }), "Puan: 0 · Boş: 10");
});

test("Negatif puan korunur, fazla yanıt reddedilir", () => {
  assert.equal(score({ correct: 0, wrong: 2 }), "Puan: -2 · Boş: 8");
  assert.throws(() => score({ correct: 8, wrong: 3 }), RangeError);
});

function request(t, response) {
  t.mock.method(globalThis, "fetch", async url => {
    assert.equal(url, "/report?n=7");
    return response;
  });
  return searchSize("7");
}

test("Sıfır uygun salon başarıdır", async t => {
  const result = await request(t, Response.json({ scanned: 7, suitable: 0 }));
  assert.equal(result.kind, "success");
});

test("Girdi hatası ayrı bildirilir", async t => {
  assert.equal((await request(t, new Response(null, { status: 400 }))).kind, "invalid");
});

test("Farklı salon sayısı başarı sayılmaz", async t => {
  const result = await request(t, Response.json({ scanned: 5, suitable: 2 }));
  assert.equal(result.kind, "failure");
});

test("Bozuk JSON başarı sayılmaz", async t => {
  assert.equal((await request(t, new Response("{"))).kind, "failure");
});
