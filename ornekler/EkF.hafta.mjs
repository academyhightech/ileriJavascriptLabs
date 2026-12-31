import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const weeks = [
  "B01.karar.test.mjs",
  "B02.onbellek.test.mjs",
  "B03.test.mjs",
  "B04.akis.test.mjs",
  "B05.pano.test.mjs",
  "B06.bekle.test.mjs",
  "B07.aktar.browser.mjs",
  "B08.desen.test.mjs",
  "B09.iz.test.mjs",
  "B10.sonuc.test.mjs",
  "B11.yaris.browser.mjs",
  "B12.test.mjs",
  "B13.test.mjs",
  "B14.test.mjs",
];

const [week, ...extra] = process.argv.slice(2);
if (extra.length || !/^(?:[1-9]|1[0-4])$/.test(week)) {
  console.error("Kullanım: node ornekler/EkF.hafta.mjs 1 (1–14)");
  process.exitCode = 2;
} else {
  const file = weeks[Number(week) - 1];
  console.log("Hafta", week, "·", file);
  const result = spawnSync(process.execPath, [
    "--test", fileURLToPath(new URL(file, import.meta.url)),
  ], { stdio: "inherit" });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
