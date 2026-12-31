import { reserve } from "./B01.mjs";

const roomPrototype = {
  capacity: 24,
  available() {
    return this.capacity - this.occupied;
  },
  request(size) {
    return reserve(this, size);
  }
};

export function createRoom() {
  const room = Object.create(roomPrototype);
  room.occupied = 20;
  return room;
}
