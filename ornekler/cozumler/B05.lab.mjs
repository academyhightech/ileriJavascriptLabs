import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "../B03.mjs";
import { observe } from "../B05.mjs";

test("1. Yöntemi okumak ve çağırmak farklı izler bırakır", () => {
  const events = [];
  const watched = observe(createRoom(), events);
  const read = watched.available;
  assert.deepEqual(events, [{ op: "get", key: "available" }]);
  events.length = 0;
  assert.equal(read.call(watched), 4);
  assert.deepEqual(events, [
    { op: "get", key: "capacity" },
    { op: "get", key: "occupied" }
  ]);
});

test("2. Görünümdeki yazma hedefin doluluğunu değiştirmez", () => {
  const target = createRoom();
  const events = [];
  const view = Object.create(observe(target, events));
  assert.equal(Reflect.set(view, "occupied", 21), true);
  assert.deepEqual(events, [{ op: "set", key: "occupied" }]);
  assert.equal(Object.hasOwn(view, "occupied"), true);
  assert.equal(view.occupied, 21);
  assert.equal(target.occupied, 20);
  view.occupied = 22;
  assert.equal(view.occupied, 22);
  assert.equal(target.occupied, 20);
  assert.equal(events.length, 1);
});

function observeWrites(target, events) {
  return new Proxy(target, {
    set(target, key, value, receiver) {
      let ok;
      try {
        ok = Reflect.set(target, key, value, receiver);
      } catch (error) {
        events.push({ key, outcome: "threw" });
        throw error;
      }
      events.push({ key, outcome: ok ? "ok" : "rejected" });
      return ok;
    }
  });
}

test("3. Başarılı yazma aynı değeri de yazabilir", () => {
  const target = createRoom();
  const events = [];
  const watched = observeWrites(target, events);
  for (let i = 0; i < 2; i++) {
    assert.equal(Reflect.set(watched, "occupied", 21), true);
    assert.equal(target.occupied, 21);
  }
  assert.deepEqual(events, [
    { key: "occupied", outcome: "ok" },
    { key: "occupied", outcome: "ok" }
  ]);
});

test("3. Aynı ret katı kipte atama hatasına dönüşür", () => {
  const target = Object.freeze(createRoom());
  const events = [];
  const watched = observeWrites(target, events);
  assert.equal(Reflect.set(watched, "occupied", 21), false);
  assert.equal(target.occupied, 20);
  assert.throws(() => { watched.occupied = 21; }, TypeError);
  assert.equal(target.occupied, 20);
  assert.deepEqual(events, [
    { key: "occupied", outcome: "rejected" },
    { key: "occupied", outcome: "rejected" }
  ]);
});

test("3. Ayarlayıcı bir kez çalışır ve özgün hata korunur", () => {
  let count = 0;
  const failure = new Error("Kayıt kapalı");
  const events = [];
  const watched = observeWrites({
    set occupied(value) {
      count++;
      throw failure;
    }
  }, events);
  assert.throws(() => Reflect.set(watched, "occupied", 21),
    error => error === failure);
  assert.equal(count, 1);
  assert.deepEqual(events, [{ key: "occupied", outcome: "threw" }]);
});

test("Düzeltme görünümü yalnızca sınav puanını vekilden okur", () => {
  const record = {
    homework: 70,
    exam: 90,
    get grade() { return (this.homework + this.exam) / 2; }
  };
  const events = [];
  const watched = observe(record, events);
  const view = Object.create(watched);
  view.homework = 80;
  assert.equal(record.homework, 70);
  assert.equal(Object.hasOwn(view, "homework"), true);
  events.length = 0;
  assert.equal(watched.grade, 80);
  assert.deepEqual(events.map(e => e.key), ["grade", "homework", "exam"]);
  events.length = 0;
  assert.equal(view.grade, 85);
  assert.deepEqual(events.map(e => e.key), ["grade", "exam"]);

  const withoutReceiver = new Proxy(record, {
    get(target, key) {
      events.push({ op: "get", key });
      return Reflect.get(target, key);
    }
  });
  const otherView = Object.create(withoutReceiver);
  otherView.homework = 80;
  assert.equal(Object.hasOwn(otherView, "homework"), true);
  assert.equal(record.homework, 70);
  for (const source of [withoutReceiver, otherView]) {
    events.length = 0;
    assert.equal(source.grade, 80);
    assert.deepEqual(events.map(e => e.key), ["grade"]);
  }
});
