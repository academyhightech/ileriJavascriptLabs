import { loadAndReserve } from "./B01.mjs";

const a = { capacity: 24, occupied: 20 };
const gate = Promise.withResolvers();
const result = loadAndReserve(() => gate.promise, 4);
console.log("1. Çağrıdan sonra", a.occupied);
gate.resolve(a);
console.log("2. Kayıt sağlandı", a.occupied);
const decision = await result;
console.log("3. Karar alındı", decision, a.occupied);
