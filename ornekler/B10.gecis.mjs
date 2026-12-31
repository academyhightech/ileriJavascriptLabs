/** @typedef {{ scanned: number, suitable: number }} Report */

/** @param {Report} report */
export function describe(report) {
  return report.scanned + " salondan " + report.suitable + " tanesi uygun.";
}
