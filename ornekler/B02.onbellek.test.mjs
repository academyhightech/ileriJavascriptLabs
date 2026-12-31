import test from "node:test";
import assert from "node:assert/strict";
import { createDesk } from "./B02.mjs";
import { createDisplay, staleDisplay } from "./B02.onbellek.mjs";

test("Yalnız gişe kimliğine bakan önbellek eski sonucu döndürür", () => {
  const a = createDesk();
  const show = staleDisplay();
  assert.equal(show(a), 4);
  assert.equal(a.request(3), "Kabul");
  assert.deepEqual([show(a), a.available()], [4, 1]);
});

test("Kopyadan yapılan satış A'yı yeniler, B'nin metnini korur", () => {
  const a = createDesk();
  const b = createDesk();
  const copy = { ...a };
  const calls = [];
  const { show, count } = createDisplay(free => {
    calls.push(free);
    return free + " boş";
  });
  assert.equal(show(a), "4 boş");
  assert.equal(show(b), "4 boş");
  assert.equal(copy.request(3), "Kabul");
  assert.equal(show(a), "1 boş");
  assert.equal(show(b), "4 boş");
  assert.deepEqual(calls, [4, 4, 1]);
  assert.equal(count(), 2);
});

test("Retten sonra sıfır boş yer için de eski metin kullanılabilir", () => {
  const a = createDesk();
  let calls = 0;
  const { show } = createDisplay(free => {
    calls++;
    return String(free);
  });
  assert.equal(show(a), "4");
  assert.equal(a.request(4), "Kabul");
  assert.equal(show(a), "0");
  assert.equal(a.request(1), "Yer yok");
  assert.equal(show(a), "0");
  assert.equal(calls, 2);
});

test("Aynı kaydı okuyan iki arayüz ayrı anahtardır", () => {
  const a = createDesk();
  const copy = { ...a };
  const display = createDisplay(String);
  display.show(a);
  display.show(copy);
  assert.equal(display.count(), 2);
  assert.equal(display.remove(a), true);
  assert.equal(display.remove(a), false);
  assert.equal(display.count(), 1);
  assert.equal(copy.request(2), "Kabul");
  assert.equal(display.show(copy), "2");
  display.clear();
  assert.equal(display.count(), 0);
  assert.equal(a.available(), 2);
  assert.equal(a.occupied(), 22);
});

test("Bir ekranın temizlenmesi diğer ekranı etkilemez", () => {
  const a = createDesk();
  const left = createDisplay(String);
  const right = createDisplay(String);
  left.show(a);
  right.show(a);
  left.clear();
  assert.deepEqual([left.count(), right.count()], [0, 1]);
  assert.equal(a.request(1), "Kabul");
  assert.equal(left.show(a), "3");
  assert.equal(right.show(a), "3");
});
