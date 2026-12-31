import { reserve } from "./B01.mjs";

export class Room {
  #state = { capacity: 24, occupied: 20 };

  get occupied() {
    return this.#state.occupied;
  }

  available() {
    return this.#state.capacity - this.#state.occupied;
  }

  request(size) {
    return reserve(this.#state, size);
  }
}

export class LoggedRoom extends Room {
  #log = [];

  request(size) {
    const decision = super.request(size);
    this.#log.push(decision);
    return decision;
  }

  history() {
    return [...this.#log];
  }
}

export function withLog(room) {
  const log = [];
  return {
    get occupied() { return room.occupied; },
    available: () => room.available(),
    request(size) {
      const decision = room.request(size);
      log.push(decision);
      return decision;
    },
    history: () => [...log]
  };
}
