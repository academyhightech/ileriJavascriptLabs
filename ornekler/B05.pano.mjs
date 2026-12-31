export function watchOccupancy(room, render) {
  const panel = new Proxy(room, {
    set(target, key, value, receiver) {
      if (receiver !== panel || key !== "occupied") return false;
      if (!Number.isSafeInteger(target.capacity) || target.capacity <= 0) return false;
      if (!Number.isInteger(value) ||
          value < 0 || value > target.capacity) return false;

      const before = target.occupied;
      const ok = Reflect.set(target, key, value, receiver);
      if (ok && target.occupied !== before) {
        render(target.capacity - target.occupied);
      }
      return ok;
    }
  });
  return panel;
}
