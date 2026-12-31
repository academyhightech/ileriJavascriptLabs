import { readReport, type Report } from "./B10.ts";

export type Result<T> =
  | { kind: "ok"; data: T }
  | { kind: "error"; message: string };

export type Counter = Readonly<Pick<Report, "suitable">>;

export function count(value: unknown): Result<Counter> {
  try {
    const { suitable } = readReport(value);
    return { kind: "ok", data: { suitable } };
  } catch (error) {
    if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
    return { kind: "error", message: error.message };
  }
}

export function unreachable(value: never): never {
  throw new Error("Tanımsız sonuç");
}

export function label(result: Result<Counter>): string {
  switch (result.kind) {
    case "ok": return "Uygun: " + result.data.suitable;
    case "error": return result.message;
    default: return unreachable(result);
  }
}
