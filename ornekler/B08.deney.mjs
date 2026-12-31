import { measure } from "./B07.mjs";
import { byMode, report } from "./B08.mjs";

const calls = [];
async function recorded(n) {
  calls.push(n);
  return { count: 3 };
}

console.log(await byMode(7, "main"));
console.log(await report(7, measure));
console.log(await report(7, recorded));
console.log("Çağrılar", calls);
