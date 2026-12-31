import test from "node:test";
import assert from "node:assert/strict";
import { roomQueue } from "../B14.mjs";

export function workshop() {
  const queue = roomQueue();
  const remaining = new Map([["cam", 4], ["kil", 6]]);
  return (name, seats) => queue(name, async () => {
    if (!remaining.has(name) || !Number.isSafeInteger(seats) || seats < 1) return 400;
    const free = remaining.get(name);
    await Promise.resolve();
    if (free < seats) return 409;
    remaining.set(name, free - seats);
    return 201;
  });
}

test("İki grup aynı dört kişilik kontenjanı alamaz", async () => {
  const book = workshop();
  assert.deepEqual(await Promise.all([book("cam", 4), book("cam", 4)]), [201, 409]);
  assert.equal(await book("cam", 1), 409);
  assert.equal(await book("kil", 6), 201);
});

test("Hatalı grup kontenjan tüketmez veya artırmaz", async () => {
  const book = workshop();
  for (const n of [-1, 0, "1", 1.5]) assert.equal(await book("cam", n), 400);
  assert.equal(await book("taş", 1), 400);
  assert.equal(await book("cam", 3), 201);
  assert.equal(await book("cam", 2), 409);
  assert.equal(await book("cam", 1), 201);
});
