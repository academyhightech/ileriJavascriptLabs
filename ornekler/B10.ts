export type Report = { scanned: number; suitable: number };

function hasFields(value: unknown): value is Record<keyof Report, unknown> {
  return typeof value === "object" && value !== null &&
    Object.hasOwn(value, "scanned") && Object.hasOwn(value, "suitable");
}

export function readReport(value: unknown): Report {
  if (!hasFields(value)) {
    throw new TypeError("Rapor alanları eksik");
  }
  const { scanned, suitable } = value;
  if (typeof scanned !== "number" || typeof suitable !== "number" ||
      !Number.isInteger(scanned) || !Number.isInteger(suitable) ||
      scanned < 1 || scanned > 100_000 || suitable < 0 || suitable > scanned) {
    throw new RangeError("Rapor değerleri geçersiz");
  }
  return { scanned, suitable };
}

export function describe(report: Report): string {
  return report.scanned + " salondan " + report.suitable + " tanesi uygun.";
}
