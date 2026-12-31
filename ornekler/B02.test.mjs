import test from "node:test";
import assert from "node:assert/strict";
import { createDesk } from "./B02.mjs";

test("A için ayrılan yerler yalnız A'nın göstergelerini değiştirir", () => {
  const a = createDesk();
  const b = createDesk();
  const displayA = a.available;
  const sendA = a.request;

  assert.equal(displayA(), 4);
  assert.equal(sendA(3), "Kabul");
  assert.equal(a.occupied(), 23);
  assert.equal(displayA(), 1);
  assert.equal(b.occupied(), 20);
  assert.equal(b.available(), 4);
});

test("B dolduğunda A son dört yerini hâlâ verebilir", () => {
  const a = createDesk();
  const b = createDesk();

  assert.equal(b.request(4), "Kabul");
  assert.equal(b.request(1), "Yer yok");
  assert.equal(b.occupied(), 24);
  assert.equal(a.request(4), "Kabul");
  assert.equal(a.available(), 0);
  assert.equal(b.available(), 0);
});

test("Arayüzü kopyalayınca işlevler aynı kayda ulaşır", () => {
  const a = createDesk();
  const copy = { ...a };

  assert.notEqual(copy, a);
  assert.equal(copy.request, a.request);
  assert.equal(copy.request(2), "Kabul");
  assert.equal(a.occupied(), 22);
  assert.equal(copy.available(), 2);
});
