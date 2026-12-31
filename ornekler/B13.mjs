import { EventEmitter } from "node:events";

export function openPanel(bus, room, draw) {
  function refresh() {
    draw(room);
  }
  bus.on("update", refresh);
  return () => bus.off("update", refresh);
}

export function measure(clean, rounds = 5) {
  const bus = new EventEmitter();
  const rows = [];
  let calls = 0;
  for (let i = 1; i <= rounds; i++) {
    const close = openPanel(bus, { id: i }, () => calls++);
    if (clean) close();
    calls = 0;
    bus.emit("update");
    rows.push([i, bus.listenerCount("update"), calls]);
  }
  return rows;
}

if (import.meta.main) {
  for (const clean of [false, true]) {
    console.log(clean ? "Temizlik var" : "Temizlik yok");
    console.table(measure(clean).map(([tur, kayıt, çizim]) =>
      ({ tur, kayıt, çizim })));
  }
}
