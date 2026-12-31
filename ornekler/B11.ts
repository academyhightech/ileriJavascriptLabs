import { describe, readReport } from "./B10.ts";

export const initial = { busy: false, text: "Henüz tarama yapılmadı." };
export const loading = { busy: true, text: "Taranıyor…" };

export type Result = {
  busy: false;
  kind: "success" | "invalid" | "failure";
  text: string;
};

export async function search(form: HTMLFormElement): Promise<Result> {
  const n = String(new FormData(form).get("n"));
  return searchSize(n);
}

export async function searchSize(n: string): Promise<Result> {
  try {
    const response = await fetch("/report?" + new URLSearchParams({ n }));
    if (response.status === 400) {
      return { busy: false, kind: "invalid", text: "1 ile 100 000 arasında bir tam sayı girin." };
    }
    if (!response.ok) throw new Error("Hizmet hatası");
    const data: unknown = await response.json();
    const report = readReport(data);
    if (report.scanned !== Number(n)) throw new Error("Farklı tarama");
    return { busy: false, kind: "success", text: describe(report) };
  } catch {
    return { busy: false, kind: "failure", text: "Rapor alınamadı. Yeniden deneyin." };
  }
}
