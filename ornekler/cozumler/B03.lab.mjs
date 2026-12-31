import test from "node:test";
import assert from "node:assert/strict";
import { createRoom } from "../B03.mjs";

function findOwner(object, key) {
  for (let current = object; current !== null;
       current = Object.getPrototypeOf(current)) {
    if (Object.hasOwn(current, key)) return current;
  }
  return null;
}

test("1. Arama ilk eşleşmede durur", () => {
  const a = createRoom();
  const proto = Object.getPrototypeOf(a);
  assert.equal(findOwner(a, "occupied"), a);
  assert.equal(findOwner(a, "capacity"), proto);
  assert.equal(findOwner(a, "toString"), Object.prototype);
  assert.equal(findOwner(a, "floor"), null);
  a.capacity = undefined;
  assert.equal(findOwner(a, "capacity"), a);
  delete a.capacity;
  assert.equal(findOwner(a, "capacity"), proto);
});

test("1. Prototipsiz kayıtta toString yoktur", () => {
  assert.equal(findOwner(Object.create(null), "toString"), null);
});

test("2. Bakım bittiğinde güncel varsayılan görünür", () => {
  const defaults = { capacity: 24 };
  const a = Object.create(defaults);
  const b = Object.create(defaults);
  a.capacity = 22;
  defaults.capacity = 26;
  assert.deepEqual([a.capacity, b.capacity], [22, 26]);
  a.capacity = undefined;
  assert.equal(findOwner(a, "capacity"), a);
  assert.deepEqual([a.capacity, b.capacity], [undefined, 26]);
  delete a.capacity;
  assert.deepEqual([a.capacity, b.capacity], [26, 26]);
  assert.equal(findOwner(a, "capacity"), defaults);
});

test("3. Bağlı göstergeler aynı yöntemi ayrı salonlarda çalıştırır", () => {
  const a = createRoom();
  const b = createRoom();
  const method = a.available;
  const showA = method.bind(a);
  const showB = method.bind(b);
  assert.throws(() => method(), TypeError);
  assert.deepEqual([showA(), showB()], [4, 4]);
  assert.equal(a.request(4), "Kabul");
  assert.deepEqual([showA(), showB()], [0, 4]);
  assert.equal(b.request(5), "Yer yok");
  assert.deepEqual([showA(), showB()], [0, 4]);
});

test("4. Ortak dizide görünen kayıt yerel dizilerde ayrılır", () => {
  const defaults = { requests: [] };
  const a = Object.create(defaults);
  const b = Object.create(defaults);
  a.requests.push(3);
  assert.equal(a.requests, b.requests);
  assert.deepEqual(b.requests, [3]);
  a.requests = [];
  b.requests = [];
  a.requests.push(2);
  assert.notEqual(a.requests, b.requests);
  assert.deepEqual(a.requests, [2]);
  assert.deepEqual(b.requests, []);
  assert.deepEqual(defaults.requests, [3]);
});

test("Teslim süresini en yakın istisna belirler", () => {
  const university = { days: 7 };
  const faculty = Object.create(university);
  faculty.days = 10;
  const course = Object.create(faculty);
  course.days = 12;
  const otherFaculty = Object.create(university);
  const otherCourse = Object.create(otherFaculty);
  function check(days, owner) {
    assert.equal(course.days, days);
    assert.equal(findOwner(course, "days"), owner);
    assert.equal(otherCourse.days, 7);
    assert.equal(findOwner(otherCourse, "days"), university);
  }
  check(12, course);
  delete course.days;
  check(10, faculty);
  delete faculty.days;
  check(7, university);
});
