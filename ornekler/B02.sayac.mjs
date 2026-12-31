function makeCounter() {
  let count = 20;
  const read = () => count;
  const addOne = () => { count += 1; };
  return { read, addOne };
}

function report(read) {
  const count = 99;
  return [count, read()];
}

const a = makeCounter();
const b = makeCounter();
const before = a.read();
const readA = a.read;

a.addOne();
console.log(before, readA(), b.read());
console.log(...report(readA));
