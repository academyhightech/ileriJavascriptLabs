import { readReport, type Report } from "../B10.ts";

export function readForRequest(expected: number, value: unknown): Report {
  const report = readReport(value);
  if (report.scanned !== expected) {
    throw new RangeError("Salon sayısı istekle uyuşmuyor");
  }
  return report;
}

export type Answers = { correct: number; wrong: number };

function hasAnswers(value: unknown): value is Record<keyof Answers, unknown> {
  return typeof value === "object" && value !== null &&
    Object.hasOwn(value, "correct") && Object.hasOwn(value, "wrong");
}

export function readAnswers(value: unknown): Answers {
  if (!hasAnswers(value)) {
    throw new TypeError("Yanıt alanları eksik");
  }
  const { correct, wrong } = value;
  if (typeof correct !== "number" || typeof wrong !== "number" ||
      !Number.isInteger(correct) || !Number.isInteger(wrong) ||
      correct < 0 || wrong < 0 || correct + wrong > 10) {
    throw new RangeError("Yanıt sayıları geçersiz");
  }
  return { correct, wrong };
}
