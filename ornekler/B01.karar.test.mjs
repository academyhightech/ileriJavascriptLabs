import test from "node:test";
import assert from "node:assert/strict";
import { planFor, quoteFour, trace, tooEarly } from "./B01.karar.mjs";

test("İç çağrı dönünce dış çağrı kaldığı yerden sürer", () => {
  assert.deepEqual(trace(), ["giriş", "karar", "dönüş"]);
});
test("İç işlev henüz başlatılmamış bağa erişir", () => {
  // Node.js 24 (V8): tanımsız ad ile başlatılmamış bağı ayır.
  assert.throws(tooEarly, { name: "ReferenceError", message: /before initialization/ });
});
test("İki önizleme de son dört koltuğu boş bulur", () => {
  const room = Object.freeze({ capacity: 24, occupied: 20 });
  assert.deepEqual(quoteFour(room), ["Kabul", 24]);
  assert.deepEqual(quoteFour(room), ["Kabul", 24]);
  assert.equal(room.occupied, 20);
});
test("Aynı grup iki farklı salonda iki farklı karar alır", () => {
  const four = planFor(4);
  const a = { capacity: 24, occupied: 20 };
  const b = { capacity: 24, occupied: 21 };
  assert.equal(four(a).decision, "Kabul");
  const { decision, next } = four(b);
  assert.equal(decision, "Yer yok");
  assert.deepEqual(next, b);
  assert.notEqual(next, b);
});
