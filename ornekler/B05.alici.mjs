const room = {
  capacity: 24,
  occupied: 20,
  get free() {
    return this.capacity - this.occupied;
  }
};

const direct = new Proxy(room, {
  get(target, key) {
    return target[key];
  }
});

const forwarded = new Proxy(room, {
  get(target, key, receiver) {
    return Reflect.get(target, key, receiver);
  }
});

function duringRepair(parent) {
  const view = Object.create(parent);
  view.capacity = 22;
  return view.free;
}

console.log(direct.free, forwarded.free);
console.log(duringRepair(room), duringRepair(direct),
  duringRepair(forwarded));
