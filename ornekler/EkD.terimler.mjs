import test from "node:test";
import assert from "node:assert/strict";

export function makeDesk(room) {
  let sold = 0;
  return {
    sell: () => ++sold,
    read: () => ({ ...room, sold }),
  };
}

test("A · kapanım (closure)", () => {
  const room = { code: "A" };
  const first = makeDesk(room);
  const second = makeDesk(room);
  first.sell();
  first.sell();
  assert.deepEqual([first.read().sold, second.read().sold], [2, 0]);
});

test("B · yüzeysel kopya (shallow copy)", () => {
  const room = { code: "A", seat: { row: 3 } };
  const copy = makeDesk(room).read();
  assert.notStrictEqual(copy, room);
  assert.strictEqual(copy.seat, room.seat);
  copy.code = "B";
  copy.seat.row = 4;
  assert.deepEqual([room.code, room.seat.row], ["A", 4]);
});
