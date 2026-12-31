import { readAnswers } from "./B10.lab.ts";

export function score(input: unknown): string {
  const { correct, wrong } = readAnswers(input);
  return `Puan: ${4 * correct - wrong} · Boş: ${10 - correct - wrong}`;
}

export function grade(form: HTMLFormElement): string {
  const data = new FormData(form);
  function field(name: string) {
    const raw = data.get(name);
    if (typeof raw !== "string" || !/^(0|[1-9]|10)$/.test(raw)) return null;
    return Number(raw);
  }
  try {
    return score({ correct: field("correct"), wrong: field("wrong") });
  } catch (error) {
    if (!(error instanceof RangeError || error instanceof TypeError)) throw error;
    return "İki tam sayı girin. Toplam en fazla 10 olabilir.";
  }
}
