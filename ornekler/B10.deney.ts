import { describe, readReport, type Report } from "./B10.ts";

const impossible: Report = { scanned: 7, suitable: 8 };
console.log(describe(impossible));

for (const raw of ['{"scanned":7,"suitable":4}', '{"scanned":7,"suitable":"4"}',
                   '{"scanned":7,"suitable":8}', '{"error":"INVALID_N"}']) {
  const input: unknown = JSON.parse(raw);
  try {
    console.log(describe(readReport(input)));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    console.log(error.message);
  }
}
