import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";

export function observe(bus, render) {
  const changed = value => render("not", value);
  const absent = value => render("devam", value);
  bus.on("grade", changed);
  bus.on("absence", absent);
  return () => {
    bus.off("grade", changed);
    bus.off("absence", absent);
  };
}

for (const event of ["grade", "absence"]) {
  test(event + " için ortak kayıt korunur", () => {
    const bus = new EventEmitter();
    let audit = 0;
    bus.on(event, () => audit++);
    const baseline = bus.listenerCount(event);
    const seen = [];
    for (let i = 1; i <= 5; i++) {
      const stop = observe(bus, (...args) => seen.push(args));
      bus.emit(event, i);
      bus.emit(event, i + 10);
      stop();
      stop();
      bus.emit(event, -1);
      assert.equal(bus.listenerCount(event), baseline);
      assert.equal(seen.length, 2 * i);
      assert.deepEqual(seen.at(-2), [event === "grade" ? "not" : "devam", i]);
      assert.deepEqual(seen.at(-1), [event === "grade" ? "not" : "devam", i + 10]);
    }
    assert.equal(audit, 15);
  });
}
