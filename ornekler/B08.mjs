import { measure } from "./B07.mjs";
import { offload } from "./B07.page.mjs";

export async function byMode(n, mode) {
  let result;
  if (mode === "main") result = measure(n);
  else if (mode === "worker") result = await offload(n);
  else throw new RangeError("Bilinmeyen tarama yöntemi");
  return { scanned: n, suitable: result.count };
}

export { report } from "./B08.report.mjs";
