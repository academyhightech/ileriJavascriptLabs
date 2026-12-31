import assert from "node:assert/strict";
import test from "node:test";

const rooms = [
  { code: "A", capacity: 24, sold: 20 },
  { code: "B", capacity: 32, sold: 32 },
];

function remaining(code) {
  const room = rooms.find(item => item.code === code);
  if (room === undefined && process.argv[2] !== "hata") return null;
  return room.capacity - room.sold;
}

test("A · dört boş koltuk", () => assert.equal(remaining("A"), 4));
test("B · dolu salon", () => assert.equal(remaining("B"), 0));
test("C · bilinmeyen salon", () => assert.equal(remaining("C"), null));
