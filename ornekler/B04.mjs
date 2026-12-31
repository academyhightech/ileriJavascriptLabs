export function* openings(rooms, trace) {
  for (const [name, room] of rooms) {
    const free = room.available();
    trace.push(name);
    yield { name, free };
  }
}

export function firstFit(rows, size) {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError("Geçersiz grup büyüklüğü");
  }
  for (const row of rows) {
    if (row.free >= size) return row;
  }
  return null;
}
