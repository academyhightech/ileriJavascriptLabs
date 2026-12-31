export function observe(room, events) {
  return new Proxy(room, {
    get(target, key, receiver) {
      events.push({ op: "get", key });
      return Reflect.get(target, key, receiver);
    },
    set(target, key, value, receiver) {
      events.push({ op: "set", key });
      return Reflect.set(target, key, value, receiver);
    }
  });
}
