import { reserve } from "./B01.mjs";

// Sözleşme: iki sayısal veri alanı taşıyan yalın salon kaydı.
export const planFor = size => room => {
  const next = { capacity: room.capacity, occupied: room.occupied };
  const decision = reserve(next, size);
  return { decision, next };
};

export const compose = (after, before) => value => after(before(value));
export const report = ({ decision, next }) => [decision, next.occupied];
export const quoteFour = compose(report, planFor(4));

export function trace() {
  const steps = [];
  outer();
  function outer() {
    steps.push("giriş");
    inner();
    steps.push("dönüş");
  }
  function inner() {
    steps.push("karar");
  }
  return steps;
}

export function tooEarly() {
  return read();
  function read() { return size; }
  const size = 4;
}
