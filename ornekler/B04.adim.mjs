function* labels() {
  yield "A";
  yield "B";
}

const cursor = labels();
console.log(cursor[Symbol.iterator]() === cursor);
for (let step = 1; step <= 3; step += 1) {
  const { value, done } = cursor.next();
  console.log(step, value, done);
}
console.log(Array.from(cursor).length);
console.log(Array.from(labels()).length);
