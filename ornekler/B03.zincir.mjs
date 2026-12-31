const defaults = { capacity: 24 };
const a = Object.create(defaults);
const b = Object.create(defaults);

function inspect() {
  console.log(a.capacity, b.capacity,
    Object.hasOwn(a, "capacity"), "capacity" in a);
}

inspect();
a.capacity = 22;
inspect();
a.capacity = undefined;
inspect();
delete a.capacity;
inspect();
