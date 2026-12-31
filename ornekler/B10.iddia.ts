import type { Report } from "./B10.ts";

const input: unknown = JSON.parse('{"scanned":7,"suitable":"4"}');
const report = input as Report;
console.log(typeof report.suitable);
console.log(JSON.stringify(report.suitable + 1));
