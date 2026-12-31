import { reserve } from "./B01.mjs";

export function createDesk() {
  const room = { capacity: 24, occupied: 20 };
  const occupied = () => room.occupied;
  const available = () => room.capacity - room.occupied;
  const request = size => reserve(room, size);
  return { occupied, available, request };
}
