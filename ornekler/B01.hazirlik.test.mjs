import test from "node:test";
import assert from "node:assert/strict";
import { loadAndReserve } from "./B01.mjs";

test("Son iki koltuğu ayır", async () => {
  const room = { capacity: 10, occupied: 8 };
  console.log(room.occupied);
  const result = await loadAndReserve(async () => room, 2);
  console.log(room.occupied);
  assert.equal(result, "Kabul");
  assert.equal(room.occupied, 10);
});
