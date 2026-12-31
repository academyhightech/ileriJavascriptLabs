import { readReport, type Report } from "../B10.ts";

export function readForRequest(expected: number, value: unknown): Report {
  const report = readReport(value);
  if (report.scanned !== expected) {
    throw new RangeError("Salon sayısı istekle uyuşmuyor");
  }
  return report;
}

export type Answers = { correct: number; wrong: number };

export function readAnswers(value: unknown): Answers {
  if (typeof value !== "object" || value === null ||
      !("correct" in value) || !("wrong" in value)) {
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
